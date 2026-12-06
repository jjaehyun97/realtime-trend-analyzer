"use client";

import { KeyRound, ShieldCheck, Trash2, X } from "lucide-react";
import { useState } from "react";

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  serverKeyConfigured: boolean;
  onSaveKey: (key: string) => void;
}

export function ApiKeyModal({
  isOpen,
  onClose,
  apiKey,
  serverKeyConfigured,
  onSaveKey,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(apiKey);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKey(draft.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111520] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                Gemini API &amp; Deep Research 연동
              </h2>
              <p className="text-xs text-slate-400">
                실시간 웹 그라운딩 및 Gemini Deep Research Agent 실행용
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#0b0e16] p-3.5 text-xs text-slate-300 leading-relaxed">
          <div className="flex items-center gap-2 font-medium text-emerald-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              기본 내장된 2026년 12월 Gemini Deep Research 리포트는 API 키 없이도
              100% 작동합니다.
            </span>
          </div>
          <p className="mt-1.5 text-slate-400">
            브라우저에 입력한 키는 <code className="text-indigo-300">sessionStorage</code>에만
            임시 보관되며 서버나 Git 저장소에 저장되지 않습니다.
            {serverKeyConfigured && (
              <span className="mt-1 block text-emerald-300">
                ✓ 현재 서버 환경변수(GEMINI_API_KEY)가 이미 설정되어 있습니다.
              </span>
            )}
          </p>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="gemini-key-input"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Google Gemini API Key (선택 사항)
            </label>
            <input
              id="gemini-key-input"
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setDraft("");
                onSaveKey("");
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              저장된 키 삭제
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-800 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
              >
                취소
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                적용하기
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
