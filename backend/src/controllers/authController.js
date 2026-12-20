//  authController.js  -  the security guard of our app

import { User } from "../Models/userModel.js";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import imagekit from "../utils/ImagekitIO.js";
import { forgotPasswordMailGenContent, sendMail } from "../utils/mail.js";
import {
  createSendToken,
  defaultAvatarUrl,
  filterObj,
} from "../utils/token.js";

// 1. SIGNUP - make new account
const signup = async (req, res) => {
  try {
    const newUser = await User.create({
      name: req.body.name,
      email: req.body.email,
      phoneNumber: req.body.phoneNumber,
      password: req.body.password,
      passwordConfirm: req.body.passwordConfirm,
      avatar: { url: req.body.avatar || defaultAvatarUrl(req.body.name) },
    });
    createSendToken(newUser, 201, res);
  } catch (error) {
    const duplicatedField = Object.keys(error.keyPattern || {})[0];
    const message = duplicatedField
      ? `An account with that ${duplicatedField} already exists`
      : error.message;

    res.status(400).json({ message });
  }
};

// 2. LOGIN - check email + password, then give a token
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new Error("Please Provide email and password");
    }

    const user = await User.findOne({ email }).select("+password");

    if (
      !user ||
      (await user.correctPassword(password, user.password)) === false
    ) {
      throw new Error("Incorrect email or password");
    }

    createSendToken(user, 200, res);
  } catch (error) {
    res.status(401).json({ status: "fail", message: error.message });
  }
};

// 3. LOGOUT - throw the cookie away
const logout = (req, res) => {
  const cookieOptions = {
    expires: new Date(0),
    httpOnly: true,
    path: "/",
  };

  if (process.env.NODE_ENV === "production") {
    cookieOptions.sameSite = "none";
    cookieOptions.secure = true;
  } else {
    cookieOptions.sameSite = "lax";
    cookieOptions.secure = false;
  }

  res.cookie("jwt", "loggedout", cookieOptions);

  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
};

// 4. PROTECT - the guard
const protect = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.jwt && req.cookies.jwt !== "loggedout") {
      token = req.cookies.jwt;
    }

    if (!token) {
      throw new Error("You are not logged in!! Please login to access");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      throw new Error("the user belonging to the token dosen't exists");
    }

    if (currentUser.changedPasswordAfter(decoded.iat)) {
      throw new Error("user recently changed the password, Please login again");
    }

    req.user = currentUser;
    next();
  } catch (error) {
    res.status(401).json({
      status: "fail",
      message: error.message,
    });
  }
};

// 5. UPDATE ME - change my name, phone or photo
const updateMe = async (req, res) => {
  try {
    const upiId = req.body.upiId !== undefined
      ? String(req.body.upiId).trim()
      : undefined;
    if (
      upiId !== undefined &&
      upiId &&
      !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(upiId)
    ) {
      return res.status(400).json({
        status: "fail",
        message: "Please enter a valid UPI ID",
      });
    }

    const filteredBody = filterObj(req.body, "name", "phoneNumber", "avatar", "upiId");

    const sentPhoto =
      req.body.avatar !== undefined && String(req.body.avatar).trim() !== "";

    const currentAvatarUrl = (req.user.avatar && req.user.avatar.url) || "";
    const usingInitials = currentAvatarUrl.includes("ui-avatars.com");

    if (sentPhoto) {
      const uploadResponse = await imagekit.upload({
        file: req.body.avatar,
        fileName: `avatar_${Date.now()}.jpg`,
        folder: "avatars",
      });
      filteredBody.avatar = {
        public_id: uploadResponse.fileId,
        url: uploadResponse.url,
      };
    } else if (
      req.body.avatar !== undefined ||
      (filteredBody.name && usingInitials)
    ) {
      filteredBody.avatar = {
        url: defaultAvatarUrl(filteredBody.name || req.user.name),
      };
    } else {
      delete filteredBody.avatar;
    }

    const updateUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
      new: true,
      runValidators: true,
    });

    // Response structure ko baaki routes (check/login) ke saath consistent rakha hai
    res.status(200).json({
      status: "success",
      user: updateUser,
      data: {
        user: updateUser,
      },
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
    });
  }
};

// 6. UPDATE PASSWORD - I know my old password, change it
const updatePassword = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("+password");

    if (
      !(await user.correctPassword(req.body.passwordCurrent, user.password))
    ) {
      const authError = new Error("Your current password is wrong");
      authError.statusCode = 401;
      throw authError;
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    await user.save();

    createSendToken(user, 200, res);
  } catch (error) {
    res.status(error.statusCode || 400).json({
      status: "fail",
      message: error.message,
    });
  }
};

// 7. FORGOT PASSWORD - mail me a reset link
const forgotPassword = async (req, res) => {
  const genericResponse = {
    status: "success",
    message: "If that email is registered, a reset link has been sent",
  };

  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(200).json(genericResponse);

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetURL = `${process.env.ORIGIN_ACCESS_URL}/user/resetPassword/${resetToken}`;

    try {
      await sendMail({
        email: user.email,
        subject: "Reset your Password (valid for 10 mins)",
        mailGenContent: forgotPasswordMailGenContent(user.name, resetURL),
      });
    } catch (mailError) {
      const userWithToken = await User.findById(user._id).select(
        "+passwordResetToken +passwordResetExpires"
      );
      userWithToken.passwordResetToken = undefined;
      userWithToken.passwordResetExpires = undefined;
      await userWithToken.save({ validateBeforeSave: false });
      throw mailError;
    }

    res.status(200).json(genericResponse);
  } catch (error) {
    console.error("forgotPassword failed:", error);
    res.status(500).json({
      status: "fail",
      message: "Could not send the reset email, please try again later",
    });
  }
};

// 8. RESET PASSWORD - use the link from that email
const resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    }).select("+passwordResetToken +passwordResetExpires");

    if (!user) {
      throw new Error("Token is invalid or expired");
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    createSendToken(user, 200, res);
  } catch (error) {
    res.status(400).json({
      status: "fail",
      error: error.message,
    });
  }
};

// 9. CHECK - who is logged in?
const check = async (req, res) => {
  try {
    res.status(200).json({
      status: "success",
      message: "Logged In",
      user: req.user,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: "UnAuthorised",
    });
  }
};

export {
  signup,
  login,
  logout,
  protect,
  updateMe,
  resetPassword,
  forgotPassword,
  updatePassword,
  check,
};