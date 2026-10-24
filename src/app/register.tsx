import { PhoneAuthScreen } from '@/components/phone-auth';

/** New customers sign up with their mobile number only. */
export default function RegisterScreen() {
  return <PhoneAuthScreen mode="register" />;
}
