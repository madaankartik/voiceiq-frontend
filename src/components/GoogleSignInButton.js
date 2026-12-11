import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { googleLogin } from '../services/api';

export const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;

function GoogleSignInButton({ text = 'continue_with' }) {
  const navigate = useNavigate();
  const { login: loginUser } = useAuth();

  if (!GOOGLE_CLIENT_ID) return null;

  const handleSuccess = async (response) => {
    try {
      const data = await googleLogin(response.credential);
      loginUser(data.user, data.token);
      toast.success('Signed in with Google!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Google sign-in failed');
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 my-5">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs uppercase text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => toast.error('Google sign-in failed')}
          text={text}
          shape="rectangular"
          width="360"
        />
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        By continuing you agree to our{' '}
        <Link to="/terms" className="underline">Terms</Link> and{' '}
        <Link to="/privacy" className="underline">Privacy Policy</Link>.
      </p>
    </>
  );
}

export default GoogleSignInButton;
