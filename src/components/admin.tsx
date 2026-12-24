"use client";

import { type CSSProperties, type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { type BrandInput, imageUrl, ITEMS, MAX_PHOTOS, newBrand, slug, toSponsor } from "@/data/brands";
import type { Settings } from "@/data/settings";
import { textOn } from "@/lib/color";
import { readLogo, readPhoto } from "@/lib/logo";
import css from "./admin.module.css";

type Data = { live: string; brands: Record<string, BrandInput>; settings: Settings };

async function api(method: string, path: string, body?: unknown) {
  const raw = body instanceof Blob;
  const r = await fetch("/api/admin/" + path, {
    method,
    headers: raw ? undefined : { "Content-Type": "application/json" },
    body: raw ? body : JSON.stringify(body ?? {}),
  }).catch(() => null);
  if (!r) throw new Error("No connection. Try again");
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "login") location.reload();
  if (!r.ok) throw new Error(j.error === "storage" ? "The database did not answer. Try again" : j.error || "Something went wrong. Try again");
  return j;
}
const says = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again");

export function Setup({ todo }: { todo: string[] }) {
  return (
    <div className={css.gate}>
      <div className={css.box}>
        <h1>Set up the admin page</h1>
        <ol>
          {todo.includes("database") && <li>In Vercel, open Storage and connect Upstash for Redis.</li>}
          {todo.includes("password") && (
            <li>
              In Vercel, open Settings, then Environment Variables. Add <code>ADMIN_PASSWORD</code> with at least 8 characters.
            </li>
          )}
          <li>Redeploy, then come back here.</li>
        </ol>
      </div>
    </div>
  );
}

export function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    setBusy(true);
    try {
      await api("POST", "login", { password });
      location.reload();
    } catch (x) {
      setError(says(x));
      setBusy(false);
    }
  };
  return (
    <div className={css.gate}>
      <form className={css.box} onSubmit={submit}>
        <h1>Expo admin</h1>
        <label className={css.field}>
          Password
          <input name="password" type="password" autoComplete="current-password" required autoFocus />
        </label>
        {error && (
          <p className={css.error} role="alert">
            {error}
          </p>
        )}
        <button className={css.primary} disabled={busy}>
          {busy ? "Signing in" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

/** The logo, or the name when there is none. */
const Logo = ({ b }: { b: BrandInput }) => {
  const s = toSponsor(b);
  const dark = b.logoOn === "dark";
  return (
    <span className={css.logo} style={{ background: dark ? s.colors.navy : "#fff", color: dark ? "#fff" : b.colors.main }}>
      {b.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- already sized by the upload
        <img src={imageUrl(b.logo)} alt={b.name} />
      ) : (
        <b>{b.name || "Your logo"}</b>
      )}
    </span>
  );
};

/** A quick picture of a stall and a big screen while the form changes. */
function Mock({ b }: { b: BrandInput }) {
  const { colors } = toSponsor(b);
  const photo = b.photos[0];
  return (
    <div className={css.mock} style={{ "--dark": colors.navy, "--main": colors.red, "--accent": colors.yellow, "--on": textOn(colors.red) } as CSSProperties}>
      <div className={css.screen} style={photo && { backgroundImage: `linear-gradient(90deg, ${colors.navy}e0, transparent 75%), url(${imageUrl(photo.img)})` }}>
        <strong>{photo?.title || b.tagline || `Meet ${b.name || "your brand"} at the expo.`}</strong>
        <Logo b={b} />
      </div>
      <div className={css.stall}>
        <div className={css.fascia}>
          <Logo b={b} />
        </div>
        <div className={css.wall}>
          <span className={css.button}>Tap to visit</span>
        </div>
        <div className={css.carpet} />
      </div>
    </div>
  );
}

function Upload({ label, busy, onFile, accept }: { label: string; busy: boolean; onFile: (f: File) => void; accept: string }) {
  return (
    <label className={css.upload} aria-disabled={busy}>
      {busy ? "Uploading" : label}
      <input
        type="file"
        accept={accept}
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </label>
  );
}

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className={css.field}>
    {label}
    {children}
    {hint && <small>{hint}</small>}
  </label>
);

function Editor({ start, taken, onSave, onClose }: { start: BrandInput; taken: string[]; onSave: (b: BrandInput) => Promise<void>; onClose: () => void }) {
  const [b, setB] = useState(start);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const isNew = !start.id;
  const dirty = JSON.stringify(b) !== JSON.stringify(start);
  const set = (p: Partial<BrandInput>) => setB((o) => ({ ...o, ...p }));
  const run = async (what: string, f: () => Promise<void>) => {
    setBusy(what);
    setError("");
    try {
      await f();
    } catch (e) {
      setError(says(e));
    }
    setBusy("");
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const addLogo = (f: File) =>
    run("logo", async () => {
      const { blob, colors, logoOn } = await readLogo(f);
      const { id } = await api("POST", "images", blob);
      setB((o) => ({ ...o, logo: id, logoOn, colors: { ...o.colors, ...colors } }));
    });
  const addPhoto = (f: File) =>
    run("photo", async () => {
      const { id } = await api("POST", "images", await readPhoto(f));
      setB((o) => ({ ...o, photos: [...o.photos, { img: id, title: "" }] }));
    });
  const save = (e: FormEvent) => {
    e.preventDefault();
    run("save", async () => {
      const id = b.id || slug(b.name);
      if (isNew && taken.includes(id)) throw new Error("There is already a brand with that name. Edit that one instead");
      await onSave({ ...b, id });
    });
  };

  return (
    <form className={css.editor} onSubmit={save}>
      <div className={css.form}>
        <h2>{isNew ? "New brand" : "Edit " + start.name}</h2>
        <Field label="Brand name">
          <input value={b.name} maxLength={40} required onChange={(e) => set({ name: e.target.value })} />
        </Field>

        <fieldset>
          <legend>Logo</legend>
          <div className={css.row}>
            <Logo b={b} />
            <Upload label={b.logo ? "Replace logo" : "Upload logo"} busy={busy === "logo"} onFile={addLogo} accept="image/*,.svg" />
            {b.logo && (
              <button type="button" className={css.quiet} onClick={() => set({ logo: "" })}>
                Remove
              </button>
            )}
          </div>
          <small>A PNG or SVG with a clear background looks best. Brand colours are picked from it.</small>
          <div className={css.choice} role="radiogroup" aria-label="Logo background">
            {(["light", "dark"] as const).map((v) => (
              <label key={v}>
                <input type="radio" name="logoOn" checked={b.logoOn === v} onChange={() => set({ logoOn: v })} />
                {v === "light" ? "On white" : "On the dark colour"}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Colours</legend>
          <div className={css.colors}>
            {(
              [
                ["main", "Main"],
                ["dark", "Dark"],
                ["accent", "Accent"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                <input type="color" value={b.colors[k]} onChange={(e) => set({ colors: { ...b.colors, [k]: e.target.value } })} />
                <span>
                  {label}
                  <small>{b.colors[k]}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Tagline" hint="Shown on the big screens.">
          <input value={b.tagline} maxLength={60} onChange={(e) => set({ tagline: e.target.value })} />
        </Field>
        <Field label="On show at their stall">
          <select value={b.item} onChange={(e) => set({ item: e.target.value })}>
            {Object.entries(ITEMS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>

        <fieldset>
          <legend>Photos for the big screens</legend>
          {b.photos.map((p, i) => (
            <div className={css.photo} key={p.img}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized by the upload */}
              <img src={imageUrl(p.img)} alt="" />
              <input
                aria-label={`Text on photo ${i + 1}`}
                placeholder="Text on this photo"
                value={p.title}
                maxLength={48}
                onChange={(e) => set({ photos: b.photos.map((q, k) => (k === i ? { ...q, title: e.target.value } : q)) })}
              />
              <button type="button" className={css.quiet} onClick={() => set({ photos: b.photos.filter((_, k) => k !== i) })}>
                Remove
              </button>
            </div>
          ))}
          {b.photos.length < MAX_PHOTOS && <Upload label="Add photo" busy={busy === "photo"} onFile={addPhoto} accept="image/*" />}
        </fieldset>

        <Field label="About" hint="Shown when a visitor opens their stall.">
          <textarea rows={3} value={b.about} maxLength={400} onChange={(e) => set({ about: e.target.value })} />
        </Field>
        <Field label="Website">
          <input type="url" placeholder="https://" value={b.website} onChange={(e) => set({ website: e.target.value })} />
        </Field>
        <label className={css.check}>
          <input type="checkbox" checked={b.official} onChange={(e) => set({ official: e.target.checked })} />
          <span>
            This sponsor has signed
            <small>Hides the note saying it is a pitch concept, not endorsed by them.</small>
          </span>
        </label>
      </div>
      <aside className={css.side}>
        <Mock b={b} />
        {error && (
          <p className={css.error} role="alert">
            {error}
          </p>
        )}
        <div className={css.row}>
          <button className={css.primary} disabled={!!busy}>
            {busy === "save" ? "Saving" : "Save brand"}
          </button>
          <button type="button" className={css.quiet} onClick={() => (!dirty || confirm("Leave without saving?")) && onClose()}>
            Cancel
          </button>
        </div>
      </aside>
    </form>
  );
}

/** An on/off switch with its explanation. */
function Setting(p: { title: string; text: string; on: boolean; busy: string; id: string; labels: [string, string]; onPick: (v: boolean) => void }) {
  return (
    <div className={css.setting}>
      <span>
        <strong>{p.title}</strong>
        <small>{p.text}</small>
      </span>
      <button role="switch" aria-checked={p.on} aria-label={p.title} className={css.switch} disabled={!!p.busy} onClick={() => p.onPick(!p.on)}>
        <i />
        {p.busy === p.id ? "Saving" : p.labels[+p.on]}
      </button>
    </div>
  );
}

export function Admin({ start }: { start: Data }) {
  const [data, setData] = useState(start);
  const [edit, setEdit] = useState<BrandInput | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const act = async (id: string, f: () => Promise<string>) => {
    setBusy(id);
    try {
      setNote(await f());
    } catch (e) {
      setNote(says(e));
    }
    setBusy("");
  };
  const show = (b: BrandInput | null) => {
    setEdit(b);
    setNote("");
    top.current?.scrollTo(0, 0);
  };
  const change = (patch: Partial<Settings>, done: string, id = Object.keys(patch)[0]) =>
    act(id, async () => {
      setData(await api("PUT", "settings", patch));
      return done + " Visitors see the change when they open or refresh the page.";
    });
  const live = (id: string, name: string) =>
    act(id, async () => {
      setData(await api("POST", "brands", { live: id }));
      return `${name} is live. Visitors see it when they open or refresh the page.`;
    });

  const card = (id: string, name: string, face: ReactNode, colors: string[], b?: BrandInput) => {
    const on = data.live === id;
    return (
      <li key={id} className={css.card + (on ? " " + css.on : "")}>
        <div className={css.face}>{face}</div>
        <div className={css.stripe}>
          {colors.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </div>
        <h3>
          {name}
          {on && <span>Live</span>}
        </h3>
        <div className={css.actions}>
          <button className={css.primary} disabled={on || !!busy} onClick={() => live(id, name)}>
            {busy === id ? "Switching" : on ? "On the main page" : "Go live"}
          </button>
          {id !== "none" && (
            <>
              <a className={css.quiet} href={"/for/" + id} target="_blank" rel="noreferrer">
                Preview
              </a>
              <button
                className={css.quiet}
                onClick={() =>
                  act("", async () => {
                    const url = location.origin + "/for/" + id;
                    await navigator.clipboard.writeText(url).catch(() => prompt("Copy this link", url));
                    return `Link copied. It always shows ${name}, whatever is live.`;
                  })
                }
              >
                Copy link
              </button>
            </>
          )}
          {b && (
            <button className={css.quiet} onClick={() => show(b)}>
              Edit
            </button>
          )}
          {b && !on && (
            <button
              className={css.quiet}
              onClick={() =>
                confirm(`Delete ${name}, its logo and its photos?`) &&
                act(id, async () => {
                  setData(await api("DELETE", "brands", { id }));
                  return `${name} was deleted.`;
                })
              }
            >
              Delete
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className={css.page} ref={top}>
      <header className={css.head}>
        <h1>Expo admin</h1>
        <a href="/" target="_blank" rel="noreferrer">
          Open the expo
        </a>
        <button
          className={css.quiet}
          onClick={() =>
            act("", async () => {
              await api("DELETE", "login");
              location.reload();
              return "";
            })
          }
        >
          Sign out
        </button>
      </header>
      <p className={css.note} role="status">
        {note}
      </p>
      {edit ? (
        <Editor
          key={edit.id}
          start={edit}
          taken={["redbull", "none", ...Object.keys(data.brands)]}
          onClose={() => show(null)}
          onSave={async (b) => {
            setData(await api("PUT", "brands", b));
            show(null);
            setNote(`${b.name} is saved. Preview it, or go live.`);
          }}
        />
      ) : (
        <>
          <div className={css.bar}>
            <h2>World</h2>
          </div>
          <div className={css.settings}>
            <Setting
              title="Stalls"
              text="The stall buildings along the streets. Hidden by default. The mascots stand in their spots either way."
              on={data.settings.stalls}
              busy={busy}
              id="stalls"
              labels={["Hidden", "Shown"]}
              onPick={(v) => change({ stalls: v }, v ? "Stalls are shown." : "Stalls are hidden.")}
            />
            <Setting
              title="Walking visitors (NPCs)"
              text="People walking the streets and chatting at stalls. Hidden by default."
              on={data.settings.npcs}
              busy={busy}
              id="npcs"
              labels={["Hidden", "Shown"]}
              onPick={(v) => change({ npcs: v }, v ? "Visitors are shown." : "Visitors are hidden.")}
            />
            <div className={css.setting}>
              <span>
                <strong>Tapping a mascot</strong>
                <small>Each mascot stands at a stall. Tapping it opens that stall&apos;s details, or starts the catch game.</small>
              </span>
              <div className={css.segment} role="radiogroup" aria-label="Tapping a mascot">
                {(
                  [
                    ["stall", "Stall details"],
                    ["game", "Catch game"],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    role="radio"
                    aria-checked={data.settings.tap === v}
                    disabled={!!busy}
                    onClick={() =>
                      data.settings.tap !== v && change({ tap: v }, v === "stall" ? "Mascots open their stall's details." : "Mascots start the catch game.", "tap")
                    }
                  >
                    {busy === "tap" && data.settings.tap !== v ? "Saving" : label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={css.bar}>
            <h2>Brands</h2>
            <button className={css.primary} onClick={() => show(newBrand())}>
              New brand
            </button>
          </div>
          <ul className={css.grid}>
            {card(
              "redbull",
              "Red Bull",
              // eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing to optimise
              <img src="/sponsors/redbull/logo.svg" alt="" />,
              ["#D40D3E", "#00162B", "#FBCA07"],
            )}
            {Object.values(data.brands).map((b) => card(b.id, b.name, <Logo b={b} />, [b.colors.main, b.colors.dark, b.colors.accent], b))}
            {card("none", "No sponsor", <b>Each stall in its own colours</b>, ["#ff5a3c", "#2f80ff", "#ffc21a"])}
          </ul>
        </>
      )}
    </div>
  );
}
