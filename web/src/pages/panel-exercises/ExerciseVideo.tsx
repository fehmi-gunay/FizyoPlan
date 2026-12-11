import { useRef, useState } from 'react';
import { Button } from '../../components/Button.tsx';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import { isVideoPath } from './exerciseSchema.ts';
import styles from './ExerciseVideo.module.css';

const t = tr.panelExercises.video;

interface ExerciseVideoProps {
  src: string;
  // Name of the exercise for the accessible name ("Önizleme: Köprü kurma videosu")
  name: string;
}

// Video frame (tasarim-dili.md § 7.22): 16:9, loops silently, "Durdur" / "Oynat" under it. Not started on its own when
// the person asked the system for less motion. A video that cannot be opened says so in the frame.
export function ExerciseVideo({ src, name }: ExerciseVideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // KAPSAM § 6: only a /videolar/ path on our own server is played
  const [failed, setFailed] = useState(false);
  const [failedSrc, setFailedSrc] = useState(src);
  // A new address (the form's preview while typing) gets a new try
  if (failedSrc !== src) {
    setFailedSrc(src);
    setFailed(false);
  }
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function toggle() {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  }

  return (
    <div className={styles.root}>
      <div className={styles.frame}>
        {failed || !isVideoPath(src) ? (
          <p className={styles.message} role="status">
            <Icon name="videocam_off" size={2} />
            {t.failed}
          </p>
        ) : (
          <video
            ref={video}
            key={src}
            className={styles.video}
            src={src}
            aria-label={t.label(name)}
            muted
            loop
            playsInline
            autoPlay={!reducedMotion}
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      {failed || !isVideoPath(src) ? null : (
        <div>
          <Button variant="outline" onPress={toggle}>
            {playing ? t.pause : t.play}
          </Button>
        </div>
      )}
    </div>
  );
}

// The empty frame of the form's preview while no address is typed
export function EmptyVideoFrame() {
  return (
    <div className={styles.frame}>
      <p className={styles.message}>
        <Icon name="videocam_off" size={2} />
        {t.noVideo}
      </p>
    </div>
  );
}
