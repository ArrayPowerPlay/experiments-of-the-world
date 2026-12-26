/**
 * Extra brass fittings docked beside the Galileo tool bar:
 * place picker (Earth, Vacuum chamber, Moon, Mars), sound toggle with quietness note, and share link button.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import { PLACE_TITLES } from '../lesson/texts';
import { SHARE_TEXTS, copyLink, linkTo } from '../share';
import { SOUND_TEXTS, useSound } from '../sound';
import { labStore, useLab } from '../state/labStore';
import type { PlaceId } from '../types';
import styles from './HudExtras.module.css';
import { PlaceIcon, ShareIcon, SoundOffIcon, SoundOnIcon } from './HudIcons';
import { HUD_TEXTS, type QuietPlaceId } from './texts';

/** Order in which the four drop places appear in the picker. */
const PLACE_IDS: readonly PlaceId[] = ['earth', 'vacuum', 'moon', 'mars'];

/** Calls `onClose` when Escape is pressed or a pointer press occurs outside `containerRef`. */
function useDismiss(
  open: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  onClose: (restoreFocus: boolean) => void,
) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose(true);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        onClose(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, containerRef, onClose]);
}

/** Button showing the current place that opens a four-place picker popover. */
function PlacePicker() {
  const { pick } = useI18n();
  const place = useLab((state) => state.world.id);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };
  useDismiss(open, rootRef, close);

  return (
    <div className={styles.item} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.placeButton}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={open ? panelId : undefined}
        aria-label={`${pick(HUD_TEXTS.placesLabel)}: ${pick(PLACE_TITLES[place])}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <PlaceIcon place={place} />
        <span className={styles.placeName}>{pick(PLACE_TITLES[place])}</span>
      </button>

      {open && (
        <div id={panelId} className={styles.popover} role="group" aria-label={pick(HUD_TEXTS.placesAria)}>
          <div className={styles.placeGrid}>
            {PLACE_IDS.map((id) => {
              const active = id === place;
              return (
                <button
                  key={id}
                  type="button"
                  className={styles.placeOption}
                  aria-pressed={active}
                  onClick={() => {
                    labStore.setPlace(id);
                    close(true);
                  }}
                >
                  <PlaceIcon place={id} />
                  <span>{pick(PLACE_TITLES[id])}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Sound toggle button (off by default). Shows one short sentence explaining quiet places while on. */
function SoundButton() {
  const { pick } = useI18n();
  const { on, toggle } = useSound();
  const place = useLab((state) => state.world.id);
  const quietPlace: QuietPlaceId | null = place === 'earth' ? null : place;

  return (
    <div className={styles.item}>
      <button
        type="button"
        className={styles.utilButton}
        aria-pressed={on}
        aria-label={pick(on ? SOUND_TEXTS.toggleOff : SOUND_TEXTS.toggleOn)}
        onClick={toggle}
      >
        {on ? <SoundOnIcon /> : <SoundOffIcon />}
        <span className={styles.utilText}>{pick(HUD_TEXTS.soundShort)}</span>
      </button>
      {on && quietPlace && (
        <p className={styles.quietNote} role="status">
          {pick(HUD_TEXTS.quietReason[quietPlace])}
        </p>
      )}
    </div>
  );
}

/** Share link button: copies to clipboard with a brief thank-you, or opens a selectable fallback input. */
function ShareButton() {
  const { pick } = useI18n();
  const [copied, setCopied] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const inputId = useId();

  const closeFallback = (restoreFocus: boolean) => {
    setFallbackUrl(null);
    if (restoreFocus) triggerRef.current?.focus();
  };
  useDismiss(fallbackUrl !== null, rootRef, closeFallback);

  useEffect(() => {
    if (fallbackUrl !== null) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [fallbackUrl]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const handleShare = async () => {
    const result = await copyLink(linkTo(labStore.getState()));
    if (result.copied) {
      setFallbackUrl(null);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2600);
    } else {
      setCopied(false);
      setFallbackUrl(result.url);
    }
  };

  return (
    <div className={styles.item} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.utilButton}
        aria-label={pick(SHARE_TEXTS.copy)}
        aria-expanded={fallbackUrl !== null}
        onClick={() => {
          void handleShare();
        }}
      >
        <ShareIcon />
        <span className={styles.utilText}>{pick(copied ? HUD_TEXTS.copiedShort : HUD_TEXTS.shareShort)}</span>
      </button>

      {copied && (
        <p className={styles.copiedBadge} role="status">
          {pick(SHARE_TEXTS.copied)}
        </p>
      )}

      {fallbackUrl !== null && (
        <div className={styles.sharePopover} role="group" aria-label={pick(SHARE_TEXTS.fallbackLabel)}>
          <div className={styles.shareRow}>
            <label htmlFor={inputId} className={styles.shareLabel}>
              {pick(SHARE_TEXTS.fallbackLabel)}
            </label>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label={pick(SHARE_TEXTS.close)}
              onClick={() => closeFallback(true)}
            >
              ×
            </button>
          </div>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            readOnly
            value={fallbackUrl}
            className={styles.shareInput}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </div>
  );
}

/** Compact brass tray holding the place picker, sound button, and share button. */
export function HudExtras() {
  return (
    <div className={styles.extras}>
      <PlacePicker />
      <SoundButton />
      <ShareButton />
    </div>
  );
}
