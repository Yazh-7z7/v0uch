import { RECORDER_ERROR_MESSAGES, type RecorderErrorKind } from "@/client/recorderErrors";
import { Button } from "./ui/Button";
import { Notice } from "./ui/Notice";

export function ErrorPanel({ kind, onRetry, onType }: { kind: RecorderErrorKind; onRetry: () => void; onType: () => void }) {
  const message = RECORDER_ERROR_MESSAGES[kind];
  return (
    <Notice
      tone="danger"
      title={message.title}
      actions={
        <>
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
          <Button onClick={onType}>Type instead</Button>
        </>
      }
    >
      {message.help}
    </Notice>
  );
}
