import { useEffect, useMemo } from "react";

interface IntroSceneProps {
  onComplete: () => void;
  onSkip: () => void;
}

export function IntroScene({ onComplete, onSkip }: IntroSceneProps) {
  const stars = useMemo(
    () =>
      Array.from({ length: 180 }, (_, index) => ({
        id: index,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2.2 + 0.4,
        delay: Math.random() * 1.4,
        speed: Math.random() * 2.4 + 1.8,
      })),
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(onComplete, 3900);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <section className="intro-scene" aria-label="Cinematic DSA Visualizer Pro intro">
      <button className="skip-intro" onClick={onSkip}>Skip Intro</button>
      <div className="nebula nebula-one" />
      <div className="nebula nebula-two" />
      <div className="galaxy-tunnel">
        {stars.map((star) => (
          <span
            key={star.id}
            className="warp-star"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.speed}s`,
            }}
          />
        ))}
      </div>
      <div className="intro-title-wrap">
        <h1>DSA VISUALIZER PRO</h1>
        <p>Where Algorithms Come Alive</p>
        <div className="sound-hooks" aria-hidden="true">
          <span data-sound="whoosh" />
          <span data-sound="bass-impact" />
          <span data-sound="spark-tone" />
        </div>
      </div>
      <div className="collapse-ring" />
    </section>
  );
}
