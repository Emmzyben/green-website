import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';

type GoogleAuthButtonProps = {
  text: 'signin_with' | 'signup_with';
  disabled?: boolean;
  onCredential: (credential: string) => Promise<void>;
  onError: (message: string) => void;
};

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

export default function GoogleAuthButton({
  text,
  disabled = false,
  onCredential,
  onError,
}: GoogleAuthButtonProps) {
  if (!clientId) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onError('Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID for the web app and allowlist it in the backend GOOGLE_OAUTH_CLIENT_IDS.')
        }
        className="mx-auto flex w-full max-w-[320px] items-center justify-center gap-3 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        <span className="font-bold text-blue-600">G</span>
        {text === 'signin_with' ? 'Sign in with Google' : 'Sign up with Google'}
      </button>
    );
  }

  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : 'flex justify-center'}>
      <GoogleOAuthProvider clientId={clientId}>
        <GoogleLogin
          text={text}
          theme="outline"
          size="large"
          width="320"
          onSuccess={(response) => {
            if (!response.credential) {
              onError('Google did not return a sign-in credential. Please try again.');
              return;
            }
            void onCredential(response.credential);
          }}
          onError={() => onError('Google sign-in could not be completed. Please try again.')}
        />
      </GoogleOAuthProvider>
    </div>
  );
}
