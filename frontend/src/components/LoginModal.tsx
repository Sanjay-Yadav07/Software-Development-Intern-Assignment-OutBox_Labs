import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const LoginModal: React.FC = () => {
  const { loginWithGoogle, loginWithDemo } = useAuth();
  const { showToast } = useToast();

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      await loginWithGoogle(credentialResponse.credential);
      showToast('Welcome to ReachInbox!', 'Successfully signed in with Google.', 'success');
    } catch (err: any) {
      showToast('Authentication Error', err.message || 'Google Login failed.', 'error');
    }
  };

  const handleDemoLogin = async () => {
    try {
      await loginWithDemo();
      showToast('Demo Access Granted', 'Logged in as Sanjay Yadav (ReachInbox Admin).', 'success');
    } catch (err: any) {
      showToast('Demo Login Failed', err.message, 'error');
    }
  };

  const handleEmailFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Use email or fallback to demo login
    handleDemoLogin();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-100/90 backdrop-blur-sm">
      
      {/* Figma Screen 1 Login Card */}
      <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 p-8 shadow-xl text-center">
        
        {/* Title */}
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Login</h2>

        {/* Google OAuth Login */}
        <div className="flex justify-center mb-6">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => showToast('Google Auth Error', 'Failed to authenticate with Google.', 'error')}
            theme="outline"
            shape="pill"
            size="large"
            text="continue_with"
          />
        </div>

        {/* Divider */}
        <div className="flex items-center my-4">
          <div className="flex-1 border-t border-slate-200" />
          <span className="px-3 text-[11px] text-slate-400 font-medium lowercase">or sign in with email</span>
          <div className="flex-1 border-t border-slate-200" />
        </div>

        {/* Email & Password Form matching Screen 1 in Figma */}
        <form onSubmit={handleEmailFormSubmit} className="space-y-3 text-left">
          <div>
            <input
              type="email"
              placeholder="[email]"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A86B]"
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="[password]"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A86B]"
            />
          </div>

          {/* Green Figma Login Button */}
          <button
            type="submit"
            className="w-full bg-[#00A86B] hover:bg-[#00935D] text-white font-bold py-2.5 px-4 rounded-lg shadow-sm transition-all text-xs tracking-wider uppercase mt-2"
          >
            Login
          </button>
        </form>

        {/* Quick Instant Demo Access */}
        <div className="mt-6 pt-4 border-t border-slate-100">
          <button
            onClick={handleDemoLogin}
            className="w-full flex items-center justify-center space-x-2 bg-[#E6F7F0] hover:bg-[#00A86B] text-[#00A86B] hover:text-white font-bold py-2.5 px-4 rounded-xl transition-all text-xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>Instant Demo Access</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

    </div>
  );
};
