import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { toErrorCode } from "../lib/error-code.ts";
import type { Contact, ParsedCv } from "./types.ts";
import { useSaveCv } from "./useSaveCv.ts";

type LinkRow = { label: string; url: string };

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm";

function optional(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") {
    return undefined;
  }
  return trimmed;
}

export function CvReviewForm({ parsed }: { parsed: ParsedCv }) {
  const { t } = useTranslation();
  const save = useSaveCv();

  const [name, setName] = useState(parsed.contact.name);
  const [email, setEmail] = useState(parsed.contact.email ?? "");
  const [phone, setPhone] = useState(parsed.contact.phone ?? "");
  const [location, setLocation] = useState(parsed.contact.location ?? "");
  const [links, setLinks] = useState<LinkRow[]>(parsed.contact.links);
  const [cvText, setCvText] = useState(parsed.cvText);
  const [techStack, setTechStack] = useState(parsed.techStack);
  const [newSkill, setNewSkill] = useState("");

  function updateLink(index: number, changes: Partial<LinkRow>) {
    const updated = links.map((link, position) => {
      if (position === index) {
        return { ...link, ...changes };
      }
      return link;
    });
    setLinks(updated);
  }

  function removeLink(index: number) {
    setLinks(links.filter((_link, position) => position !== index));
  }

  function addLink() {
    setLinks([...links, { label: "", url: "" }]);
  }

  function addSkill() {
    const skill = newSkill.trim();
    const alreadyAdded = techStack.some((added) => added.toLowerCase() === skill.toLowerCase());
    if (skill !== "" && !alreadyAdded) {
      setTechStack([...techStack, skill]);
    }
    setNewSkill("");
  }

  function removeSkill(skill: string) {
    setTechStack(techStack.filter((added) => added !== skill));
  }

  function handleSkillKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      addSkill();
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const filledLinks = links.filter((link) => link.label.trim() !== "" && link.url.trim() !== "");
    const contact: Contact = {
      name: name.trim(),
      email: optional(email),
      phone: optional(phone),
      location: optional(location),
      links: filledLinks.map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
    };

    save.mutate({ cvText, contact, techStack });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <h2 className="font-semibold text-slate-900">{t("profile.reviewTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("profile.reviewHint")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm text-slate-700">
          {t("profile.name")}
          <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
        </label>
        <label className="text-sm text-slate-700">
          {t("profile.email")}
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
        </label>
        <label className="text-sm text-slate-700">
          {t("profile.phone")}
          <input value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
        </label>
        <label className="text-sm text-slate-700">
          {t("profile.location")}
          <input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} />
        </label>
      </div>

      <div className="text-sm text-slate-700">
        {t("profile.links")}
        {links.map((link, index) => (
          <div key={index} className="mt-1 flex gap-2">
            <input
              value={link.label}
              placeholder={t("profile.linkLabel")}
              onChange={(event) => updateLink(index, { label: event.target.value })}
              className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="url"
              value={link.url}
              placeholder="https://"
              onChange={(event) => updateLink(index, { url: event.target.value })}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button type="button" onClick={() => removeLink(index)} className="px-2 text-slate-500 hover:text-rose-700">
              ✕
            </button>
          </div>
        ))}
        <button type="button" onClick={addLink} className="mt-1 text-sm text-slate-500 hover:text-slate-900">
          + {t("profile.addLink")}
        </button>
      </div>

      <div className="text-sm text-slate-700">
        {t("profile.skills")}
        <p className="text-slate-500">{t("profile.skillsHint")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {techStack.map((skill) => (
            <span key={skill} className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
              {skill}
              <button
                type="button"
                aria-label={t("profile.removeSkill", { skill })}
                onClick={() => removeSkill(skill)}
                className="ml-2 text-slate-500 hover:text-rose-700"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={newSkill}
            maxLength={50}
            placeholder={t("profile.skillPlaceholder")}
            aria-label={t("profile.skillPlaceholder")}
            onChange={(event) => setNewSkill(event.target.value)}
            onKeyDown={handleSkillKeyDown}
            className="w-56 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={addSkill} className="text-sm text-slate-500 hover:text-slate-900">
            + {t("profile.addSkill")}
          </button>
        </div>
        {techStack.length === 0 && <p className="mt-1 text-rose-700">{t("profile.skillsRequired")}</p>}
      </div>

      <label className="text-sm text-slate-700">
        {t("profile.cvText")}
        <textarea
          value={cvText}
          onChange={(event) => setCvText(event.target.value)}
          rows={16}
          className={`${inputClass} font-mono text-xs`}
          required
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={save.isPending || techStack.length === 0}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {t("profile.save")}
        </button>
        {save.isPending && <span className="text-sm text-slate-500">{t("profile.saving")}</span>}
        {save.isSuccess && <span className="text-sm text-emerald-700">{t("profile.saved")}</span>}
        {save.isError && <span className="text-sm text-rose-700">{t(`errors.${toErrorCode(save.error)}`)}</span>}
      </div>
    </form>
  );
}
