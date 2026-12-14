import { motion, useReducedMotion } from "motion/react";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui";
import { Modal, ModalContent, ModalOverlay } from "@/components/ui/modal";
import { useTranslation } from "@/i18n/useTranslation";

interface UnitOrderModalProps {
  open: boolean;
  firstUnitLabel: string;
  targetUnitLabel: string;
  onStartFirst: () => void;
  onContinue: () => void;
  onClose: () => void;
}

const UnitOrderModal = ({
  open,
  firstUnitLabel,
  targetUnitLabel,
  onStartFirst,
  onContinue,
  onClose,
}: UnitOrderModalProps) => {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();

  return (
    <Modal open={open} onClose={onClose}>
      <ModalOverlay />
      <ModalContent className="max-w-md">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="flex w-full flex-col items-center px-6 pb-6 pt-8 text-center"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BookOpen className="h-6 w-6" />
          </span>
          <div className="mt-4 w-full space-y-2">
            <h2 className="text-center! text-lg! font-semibold! leading-snug! text-foreground">
              {t("coursePlayer.unitGateTitle")}
            </h2>
            <p className="text-center! text-sm! font-medium! leading-relaxed! text-foreground">
              <GateSentence
                template={t("coursePlayer.unitGateBody")}
                first={firstUnitLabel}
                target={targetUnitLabel}
              />
            </p>
            <p className="text-center! text-sm! leading-relaxed! text-muted-foreground">
              {t("coursePlayer.unitGateHint")}
            </p>
          </div>
          <div className="mt-5 flex w-full flex-col items-stretch gap-2">
            <Button
              type="button"
              className="h-auto! w-full! whitespace-normal! px-3 py-2 text-center!"
              onClick={onStartFirst}
              autoFocus
            >
              {t("coursePlayer.unitGateStart")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto! w-full! whitespace-normal! px-3 py-2 text-center!"
              onClick={onContinue}
            >
              {t("coursePlayer.unitGateContinue")}
            </Button>
          </div>
        </motion.div>
      </ModalContent>
    </Modal>
  );
};

function GateSentence({
  template,
  first,
  target,
}: {
  template: string;
  first: string;
  target: string;
}) {
  const [before, after = ""] = template.split("{first}");
  const withTarget = (chunk: string, key: string) =>
    chunk.split("{target}").map((part, index, parts) => (
      <span key={`${key}-${index}`}>
        {part}
        {index < parts.length - 1 ? target : null}
      </span>
    ));

  return (
    <>
      {withTarget(before, "before")}
      <span className="font-semibold text-red-600">{first}</span>
      {withTarget(after, "after")}
    </>
  );
}

export default UnitOrderModal;
