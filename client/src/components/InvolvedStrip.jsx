export default function InvolvedStrip({ title, subtitle, children }) {
  return (
    <section className="gi-strip" aria-label={title}>
      <span className="gi-strip__shine" aria-hidden="true" />
      <div className="gi-wrap gi-strip__inner">
        <h1>{title}</h1>
        {subtitle ? <p className="gi-strip__sub">{subtitle}</p> : null}
        {children}
      </div>
    </section>
  );
}
