import { RECORDER_ERROR_MESSAGES, type RecorderErrorKind } from "@/client/recorderErrors";

export function ErrorPanel({
  kind,
  onRetry,
  onType,
}: {
  kind: RecorderErrorKind;
  onRetry: () => void;
  onType: () => void;
}) {
  const message = RECORDER_ERROR_MESSAGES[kind];
  return (
    <div role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4">
      <p className="font-medium text-orange-900">{message.title}</p>
      <p className="mt-1 text-sm text-orange-900/80">{message.help}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onRetry} className="rounded-lg bg-orange-700 px-4 py-2 text-sm font-medium text-white">
          Try again
        </button>
        <button type="button" onClick={onType} className="rounded-lg border border-orange-300 px-4 py-2 text-sm font-medium text-orange-900">
          Type instead
        </button>
      </div>
    </div>
  );
}
