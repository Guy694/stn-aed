import { cx } from './cx';

// Home-page banner: brand background, white text, #bfe9df eyebrow.
// Optional `image` (already resolved, e.g. via publicPath()) shows faintly behind.
export function WelcomeBanner({ eyebrow, title, children, aside, image, imageOpacity = 0.14, className }) {
  const opacity = Math.min(0.18, Math.max(0.1, imageOpacity));
  return (
    <section
      className={cx(
        'relative isolate overflow-hidden rounded-2xl bg-brand px-6 py-7 text-white shadow-card sm:px-8 sm:py-9',
        className,
      )}
    >
      {image ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover bg-center"
          style={{ backgroundImage: `url(${image})`, opacity }}
        />
      ) : null}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          {eyebrow ? <p className="mb-2 text-sm font-medium text-[#bfe9df]">{eyebrow}</p> : null}
          <h1 className="break-words text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
          {children ? <div className="mt-2 text-[0.975rem] text-white/85">{children}</div> : null}
        </div>
        {aside}
      </div>
    </section>
  );
}

export default WelcomeBanner;
