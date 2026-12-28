import { useEffect } from 'react';
import Navbar from '../components/Navbar';

export default function DonatePage() {
  useEffect(() => {
    const existing = document.getElementById('paypal-sdk-script');
    const renderButton = () => {
      if (window.paypal?.HostedButtons) {
        const container = document.getElementById('paypal-container-KJD5KN72C249A');
        if (container && container.childElementCount === 0) {
          window.paypal
            .HostedButtons({ hostedButtonId: 'KJD5KN72C249A' })
            .render('#paypal-container-KJD5KN72C249A');
        }
      }
    };

    if (existing) {
      renderButton();
      return;
    }

    const script = document.createElement('script');
    script.id = 'paypal-sdk-script';
    script.src =
      'https://www.paypal.com/sdk/js?client-id=BAAkt7zKfWUfgsYXYpAJ4ZZGonMSABTIItj3lIYTrUVcjsjveHxR4svgu8RNz-w71BCDXf8gyAzfQAZ5vY&components=hosted-buttons&disable-funding=venmo&currency=USD';
    script.async = true;
    script.onload = renderButton;
    document.body.appendChild(script);
  }, []);

  return (
    <>
      <Navbar />
      <div className="donate-page">
        <div id="paypal-container-KJD5KN72C249A" />
      </div>
    </>
  );
}
