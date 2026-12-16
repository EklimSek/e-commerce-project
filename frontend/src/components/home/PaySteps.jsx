// How paying with KHQR works. A real sequence, so the steps are numbered.
const STEPS = [
  {
    title: "Check out",
    text: "Add your delivery address and see the total in dollars and riel.",
  },
  {
    title: "Scan the KHQR code",
    text: "The code works for 2 minutes. If it runs out, you can get a new one.",
  },
  {
    title: "Done",
    text: "We see the payment on our own and confirm your order on screen.",
  },
];

export default function PaySteps() {
  return (
    <section className="pay-steps">
      <div className="wrap pay-steps__inner">
        <div className="pay-steps__intro">
          <h2 className="pay-steps__title">Pay with your bank app</h2>
          <p className="pay-steps__text">
            No card needed. Any bank app in Cambodia that scans KHQR will work.
          </p>
        </div>
        <ol className="pay-steps__list">
          {STEPS.map((step, i) => (
            <li key={step.title} className="pay-steps__step">
              <span className="pay-steps__number" aria-hidden="true">{i + 1}</span>
              <strong className="pay-steps__step-title">{step.title}</strong>
              <span className="pay-steps__step-text">{step.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
