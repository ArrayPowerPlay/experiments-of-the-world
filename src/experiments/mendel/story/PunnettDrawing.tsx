/**
 * Accessible SVG 2×2 Punnett square showing the hybrid cross `Yy × Yy`:
 * `YY`, `Yy`, `yY` (all yellow in real genetics) and `yy` (pure green).
 */
import { useI18n } from '../../../i18n';
import styles from './MendelStory.module.css';

/** Renders the 2×2 Punnett square for F1 hybrid cross `Yy × Yy`. */
export function PunnettDrawing() {
  const { language } = useI18n();
  const label =
    language === 'vi'
      ? 'Bảng Punnett cho phép lai Yy nhân Yy: 3 ô vàng (YY, Yy, yY) và 1 ô xanh (yy)'
      : 'Punnett square for Yy crossed with Yy: 3 yellow squares (YY, Yy, yY) and 1 green square (yy)';

  return (
    <div className={styles.punnettWrap}>
      <svg
        className={styles.punnettSvg}
        viewBox="0 0 260 220"
        role="img"
        aria-label={label}
      >
        {/* Headers */}
        <text x="115" y="28" textAnchor="middle" fontSize="18" fontWeight="700" fill="#3a2618">Y</text>
        <text x="195" y="28" textAnchor="middle" fontSize="18" fontWeight="700" fill="#3a2618">y</text>
        <text x="48" y="90" textAnchor="middle" fontSize="18" fontWeight="700" fill="#3a2618">Y</text>
        <text x="48" y="168" textAnchor="middle" fontSize="18" fontWeight="700" fill="#3a2618">y</text>

        {/* YY */}
        <rect x="75" y="42" width="80" height="78" rx="6" fill="#f7e38c" stroke="#7d5c28" strokeWidth="2" />
        <circle cx="115" cy="70" r="16" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.8" />
        <text x="115" y="108" textAnchor="middle" fontSize="15" fontWeight="700" fill="#3a2618">YY</text>

        {/* Yy */}
        <rect x="155" y="42" width="80" height="78" rx="6" fill="#f7e38c" stroke="#7d5c28" strokeWidth="2" />
        <circle cx="195" cy="70" r="16" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.8" />
        <text x="195" y="108" textAnchor="middle" fontSize="15" fontWeight="700" fill="#3a2618">Yy</text>

        {/* yY */}
        <rect x="75" y="120" width="80" height="78" rx="6" fill="#f7e38c" stroke="#7d5c28" strokeWidth="2" />
        <circle cx="115" cy="148" r="16" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.8" />
        <text x="115" y="186" textAnchor="middle" fontSize="15" fontWeight="700" fill="#3a2618">yY</text>

        {/* yy */}
        <rect x="155" y="120" width="80" height="78" rx="6" fill="#cbe6bd" stroke="#3c6b2d" strokeWidth="2" />
        <circle cx="195" cy="148" r="16" fill="#63ab4a" stroke="#2b551c" strokeWidth="1.8" />
        <text x="195" y="186" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1e3d13">yy</text>
      </svg>
    </div>
  );
}
