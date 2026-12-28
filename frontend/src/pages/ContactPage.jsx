import Navbar from '../components/Navbar';

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <div className="contact-page">
        <div className="contact-card">
          <div className="contact-intro">
            <h1>Contact Us</h1>
            <p>
              If you have any questions or need support, you can reach us through the
              following:
            </p>
          </div>

          <div className="contact-grid">
            <div className="contact-box">
              <h2>Join Our Discord Server</h2>
              <p>Connect with our community and get real-time support and updates.</p>
              <a
                href="https://discord.gg/cCJauXrv9Z"
                target="_blank"
                rel="noreferrer"
              >
                Join Now
              </a>
            </div>
            <div className="contact-box">
              <h2>DM Me on Discord</h2>
              <p>
                Have a quick question or need personal assistance? Send me a direct
                message.
              </p>
              <a
                href="https://discord.com/users/thesophile"
                target="_blank"
                rel="noreferrer"
              >
                Send DM
              </a>
            </div>
            <div className="contact-box">
              <h2>Email Me Directly</h2>
              <p>Prefer email? Feel free to drop me a line anytime.</p>
              <a href="mailto:abhinavbabu.contact@gmail.com">Email Me</a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
