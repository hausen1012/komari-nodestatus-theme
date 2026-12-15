import { memo } from 'react';

interface Props {
  version: string;
  themeVersion: string;
}

const Footer = memo(function Footer({ version, themeVersion }: Props) {
  return (
    <footer className="km-footer ss-footer">
      <span className="ss-foot-item">
        <a
          className="ss-foot-link"
          href="https://github.com/hausen1012/komari-nodestatus-theme"
          target="_blank"
          rel="noopener noreferrer"
        >
          NodeStatus Theme
        </a>
        <span className="ss-foot-ver">v{themeVersion}</span>
      </span>

      <span className="ss-foot-dot" aria-hidden="true" />

      <span className="ss-foot-item">
        <span>
          Powered by{' '}
          <a
            className="ss-foot-link"
            href="https://github.com/komari-monitor/komari"
            target="_blank"
            rel="noopener noreferrer"
          >
            Komari Monitor
          </a>
          .
        </span>
        {version ? (
          <a
            id="ss-foot-version"
            className="ss-foot-ver ss-foot-ver-link"
            href="https://github.com/komari-monitor/komari/releases"
            target="_blank"
            rel="noopener noreferrer"
          >
            {version}
          </a>
        ) : null}
      </span>
    </footer>
  );
});

export default Footer;
