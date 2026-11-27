"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme, ThemeToggle } from "./theme";
import { useAuth } from "./auth";
import { URLS } from "../config";
import { Icon } from "./icons";
import { NAV_GROUPS, SECURITY_GROUPS, SECURITY_TOOLS, ALL_SECURITY_URL, type NavTool } from "./navTools";

interface Props {
  onLoginClick: () => void;
}

const SECURITY_KEY = NAV_GROUPS.length; // index of the Security mega-menu

function NavItem({ item, onPick }: { item: NavTool; onPick: () => void }) {
  return (
    <a
      href={item.href} target="_blank" rel="noreferrer" className="nav-item"
      style={{ "--t": item.accent } as React.CSSProperties}
      onClick={onPick}
    >
      <span className="nav-ic"><Icon name={item.icon} size={17} /></span>
      <span>
        <span className="nav-item-l">{item.label}</span>
        <span className="nav-item-d">{item.desc}</span>
      </span>
    </a>
  );
}

export default function Header({ onLoginClick }: Props) {
  useTheme(); // keep theme context initialised for children
  const { user, logout } = useAuth();

  const [open, setOpen] = useState<number | null>(null);
  const [mob, setMob] = useState(false);
  const [mobGroup, setMobGroup] = useState<number | null>(null);
  const [userDd, setUserDd] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const show = (i: number) => { if (hideTimer.current) clearTimeout(hideTimer.current); setOpen(i); };
  const hide = () => { hideTimer.current = setTimeout(() => setOpen(null), 160); };
  const close = () => { setOpen(null); setMob(false); setMobGroup(null); };

  // Shadow/border once the page is scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape + click-outside closes menus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setUserDd(false); } };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) setOpen(null);
      if (userRef.current && !userRef.current.contains(target)) setUserDd(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`}>
      <div className="nav-in">
        {/* Logo */}
        <a href={URLS.home} className="nav-logo" aria-label="Apple Toolkit home">
          <img src="https://apple.com/assets/apple_logo/Apple_orange.png" alt="" />
          <span>
            <span className="nav-logo-name">Apple</span>
            <span className="nav-logo-sub">TOOLKIT</span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav ref={navRef} aria-label="Tools">
          <ul className="nav-ul">
            {NAV_GROUPS.map((g, i) => (
              <li key={g.label} className="nav-li" onMouseEnter={() => show(i)} onMouseLeave={hide}>
                <button
                  className="nav-btn" aria-expanded={open === i} aria-haspopup="true"
                  aria-controls={`nav-drop-${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  {g.label}
                  <span className="nav-chev"><Icon name="chevron" size={13} stroke={2.2} /></span>
                </button>
                <div id={`nav-drop-${i}`} className={`nav-drop${open === i ? " show" : ""}`}>
                  {g.items.map(item => <NavItem key={item.label} item={item} onPick={close} />)}
                </div>
              </li>
            ))}

            {/* Security mega-menu */}
            <li className="nav-li is-mega" onMouseEnter={() => show(SECURITY_KEY)} onMouseLeave={hide}>
              <button
                className="nav-btn" aria-expanded={open === SECURITY_KEY} aria-haspopup="true"
                aria-controls="nav-drop-security"
                onClick={() => setOpen(open === SECURITY_KEY ? null : SECURITY_KEY)}
              >
                Security <span className="nav-count">{SECURITY_TOOLS.length}</span>
                <span className="nav-chev"><Icon name="chevron" size={13} stroke={2.2} /></span>
              </button>
              <div
                id="nav-drop-security"
                className={`nav-drop mega${open === SECURITY_KEY ? " show" : ""}`}
                onMouseEnter={() => show(SECURITY_KEY)} onMouseLeave={hide}
              >
                <div className="mega-grid">
                  {SECURITY_GROUPS.map(g => (
                    <div key={g.label}>
                      <div className="mega-gh">{g.label}</div>
                      {g.items.map(item => <NavItem key={item.label} item={item} onPick={close} />)}
                    </div>
                  ))}
                </div>
                <div className="mega-foot">
                  <span>{SECURITY_TOOLS.length} security tools for keys, encryption and document protection.</span>
                  <span className="mega-foot-links">
                    <a href={ALL_SECURITY_URL} onClick={close}>
                      View all <Icon name="arrow" size={14} />
                    </a>
                    <a href={URLS.security} target="_blank" rel="noreferrer" onClick={close}>
                      Open Security hub <Icon name="external" size={13} />
                    </a>
                  </span>
                </div>
              </div>
            </li>
          </ul>
        </nav>

        {/* Right actions */}
        <div className="nav-act">
          <span className="nav-hide-m"><ThemeToggle /></span>
          <span className="nav-sep nav-hide-m" aria-hidden="true" />

          {user ? (
            <div className="nav-user nav-hide-m" ref={userRef}>
              <button className="nav-user-btn" aria-expanded={userDd} aria-haspopup="menu" onClick={() => setUserDd(v => !v)}>
                <span className="nav-avatar">{user.avatar}</span>
                <span className="nav-user-name">{firstName}</span>
                <Icon name="chevron" size={13} stroke={2.2} />
              </button>
              {userDd && (
                <div className="nav-user-dd" role="menu">
                  <div className="nav-user-info">
                    <b>{user.name}</b>
                    <span>{user.email}</span>
                  </div>
                  <button className="nav-signout" role="menuitem" onClick={() => { logout(); setUserDd(false); }}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="nav-cta nav-hide-m" onClick={onLoginClick}>
              Sign in <Icon name="arrow" size={14} stroke={2} />
            </button>
          )}

          <button
            className={`nav-burger${mob ? " open" : ""}`} onClick={() => setMob(v => !v)}
            aria-label={mob ? "Close menu" : "Open menu"} aria-expanded={mob} aria-controls="nav-mobile"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div id="nav-mobile" className={`nav-mob${mob ? " open" : ""}`}>
        {NAV_GROUPS.map((g, i) => (
          <div key={g.label} className="nav-mob-g">
            <button className="nav-mob-btn" aria-expanded={mobGroup === i} onClick={() => setMobGroup(mobGroup === i ? null : i)}>
              {g.label}
              <span className="nav-chev"><Icon name="chevron" size={16} /></span>
            </button>
            {mobGroup === i && (
              <div className="nav-mob-list">
                {g.items.map(item => <NavItem key={item.label} item={item} onPick={close} />)}
              </div>
            )}
          </div>
        ))}
        <div className="nav-mob-g">
          <button className="nav-mob-btn" aria-expanded={mobGroup === SECURITY_KEY} onClick={() => setMobGroup(mobGroup === SECURITY_KEY ? null : SECURITY_KEY)}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              Security <span className="nav-count">{SECURITY_TOOLS.length}</span>
            </span>
            <span className="nav-chev"><Icon name="chevron" size={16} /></span>
          </button>
          {mobGroup === SECURITY_KEY && (
            <div className="nav-mob-list">
              {SECURITY_GROUPS.map(g => (
                <div key={g.label}>
                  <div className="nav-mob-sub">{g.label}</div>
                  {g.items.map(item => <NavItem key={item.label} item={item} onPick={close} />)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="nav-mob-foot">
          <ThemeToggle />
          {user ? (
            <button className="nav-cta" onClick={() => { logout(); close(); }}>Sign out ({firstName})</button>
          ) : (
            <button className="nav-cta" onClick={() => { close(); onLoginClick(); }}>Sign in</button>
          )}
        </div>
      </div>
    </header>
  );
}
