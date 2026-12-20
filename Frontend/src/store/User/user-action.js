import {userActions} from './user-slice.js';
import {axiosInstance} from '../../utils/axios.js';

export const getSignup = (user) => async(dispatch) => {
   try{
      dispatch(userActions.getSignupRequest());
      const {data} = await axiosInstance.post('/v1/rent/user/signup', user);
      if (data.token) localStorage.setItem('token', data.token);
      dispatch(userActions.getSignupDetails(data.user));
   }catch(error){
      dispatch(userActions.getError(error.response?.data?.message || error.message));
   }
}

export const getLogin = (user) => async(dispatch) => {
   try{
        dispatch(userActions.getLoginRequest()); 
        const {data} = await axiosInstance.post('/v1/rent/user/login', user);
        if (data.token) localStorage.setItem('token', data.token);
        dispatch(userActions.getLoginDetails(data.user));
    }catch(error){
        dispatch(userActions.getError(error.response?.data?.message || error.message));
    }   
}

export const currentUser = () => async(dispatch) => {
    try{
        dispatch(userActions.getCurrentRequest());
        const {data} = await axiosInstance.get('/v1/rent/user/me');
        dispatch(userActions.getCurrentUser(data.user))
    }
    catch{
        dispatch(userActions.getLogout(null));
    }
}

export const updateUser = (updateUser) => async(dispatch) => {
    try{
        dispatch(userActions.getUpdateUserRequest());
        const response = await axiosInstance.patch('/v1/rent/user/updateMe', updateUser);
        console.log("Update Response:", response.data);
        
        // Backend se jo updated user aa raha hai usse directly state update karein
        const updatedUser = response.data.user || response.data.data?.user || response.data;
        dispatch(userActions.getCurrentUser(updatedUser));
    }catch(error){
        dispatch(userActions.getError(error.response?.data?.message || "Update failed"));
    }
}

export const forgotPassword = (email) => async(dispatch) => {
    try{
       await axiosInstance.post('/v1/rent/user/forgotPassword',{email})
    }catch(error){
        dispatch(userActions.getError(error.response.data.message))
    }
}

export const resetPassword = (repassword,token) => async(dispatch) => {
    try{
         await axiosInstance.patch(`/v1/rent/user/resetPassword/${token}`,repassword)
    }catch(error){
        dispatch(userActions.getError(error.response.data.message))
    }
}

export const updatePassword = (passwords) => async(dispatch) => {
    try{
        dispatch(userActions.getPasswordRequest());
        await axiosInstance.patch('/v1/rent/user/updateMyPassword',passwords);
        dispatch(userActions.getPasswordSuccess(true));
    }catch(error){
        dispatch(userActions.getError(error.response.data.message))
    }
}

export const logout = () => async(dispatch) => {
    try{
        await axiosInstance.get('/v1/rent/user/logout');
        dispatch(userActions.getLogout(null));
    }catch(error){
        dispatch(userActions.getError(error.response.data.message))
    }
};