import Contours from "./contours";

/** One sentence in two giant lines that pass each other as you scroll, while the logo is drawn over them. All CSS. */
export default function Crossing() {
  return (
    <section className="crossing" aria-label="In one line">
      <div className="crossing-pin">
        <Contours />
        <p>
          <span>From a borrowed phone</span> <span>to 180 repositories</span>
        </p>
        {/* The logo's own shape as centre lines, so it can be drawn like a signature. */}
        <svg viewBox="0 0 256 256" aria-hidden="true">
          <path className="ink" pathLength={1} d="M35.5 228V166" />
          <path className="ink" pathLength={1} d="M35.5 126V93A60 60 0 0 1 95.5 33.3H97.6L165.4 222.7H167.5A60 60 0 0 0 227.5 163V28" />
          <path className="bar" d="M15.75 133.5H111.95L120.89 158.5H15.75Z" />
        </svg>
      </div>
    </section>
  );
}
