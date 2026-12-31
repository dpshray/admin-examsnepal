"use client";

import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2 } from "lucide-react";
import TextInputField from "../field/TextInputField";
import SearchInfiniteSelectField from "../field/SearchInfiniteSelectField";
import { examTypeService } from "@/service/examTypes.service";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const schema = z
  .object({
    question: z.string().trim().min(1, "Question is required"),
    exam_type_id: z.string().min(1, "Select an exam type"),
    type: z.enum(["question", "mcq"]),
    options: z.array(
      z.object({ mcq_id: z.number().optional(), option: z.string().trim() }),
    ),
    correct: z.number(),
  })
  .superRefine(({ type, options, correct }, ctx) => {
    if (type !== "mcq") return;
    const names = options.map((o) => o.option.toLowerCase());
    const message = names.some((n) => !n)
      ? "Fill in every option."
      : new Set(names).size !== names.length
        ? "Options must be different."
        : correct < 0
          ? "Mark the correct answer."
          : null;
    if (message) ctx.addIssue({ code: "custom", path: ["correct"], message });
  });

type FormState = z.infer<typeof schema>;

export interface ForumFormValues {
  question: string;
  exam_type_id: number;
  mcq?: { id?: number; option: string; is_correct: boolean }[];
}

interface ForumFormModalProps {
  open: boolean;
  topic: {
    id?: number;
    question: string;
    exam_type_id: string;
    exam_type: { id: number; name: string } | null;
    mcqs?: { id: number; option: string; is_correct: unknown }[];
  } | null;
  onCloseAction: () => void;
  onSubmitAction: (data: ForumFormValues) => Promise<void> | void;
  /** Call the delete API and refetch. Throw if it fails. */
  onDeleteOptionAction: (mcqId: number) => Promise<unknown>;
  isLoading?: boolean;
}

const emptyOptions = () => [{ option: "" }, { option: "" }];

export function ForumFormModal({
  open,
  topic,
  onCloseAction,
  onSubmitAction,
  onDeleteOptionAction,
  isLoading = false,
}: ForumFormModalProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormState>({
    resolver: zodResolver(schema),
    defaultValues: {
      question: "",
      exam_type_id: "",
      type: "question",
      options: emptyOptions(),
      correct: -1,
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "options",
  });
  const [toDelete, setToDelete] = React.useState<number | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const mcqs = topic?.mcqs ?? [];
    reset({
      question: topic?.question ?? "",
      exam_type_id: topic ? String(topic.exam_type_id) : "",
      type: mcqs.length ? "mcq" : "question",
      options: mcqs.length
        ? mcqs.map((m) => ({ mcq_id: m.id, option: m.option }))
        : emptyOptions(),
      correct: mcqs.findIndex((m) => Number(m.is_correct) === 1),
    });
    // keyed on id so a refetch doesn't wipe unsaved edits
  }, [open, topic?.id, reset]);

  const fetchExamTypes = React.useCallback(
    async (params: { page: number; per_page: number; search: string }) => {
      const res: any = await examTypeService.getAllExamType(params as any);
      const payload = res?.data ?? res;
      const items = Array.isArray(payload)
        ? payload
        : (payload?.items ?? payload?.data ?? []);
      return {
        items,
        page: payload?.page ?? payload?.current_page ?? params.page,
        totalPage: payload?.total_page ?? payload?.last_page ?? 1,
      };
    },
    [],
  );

  const disabled = isSubmitting || isLoading || deleting;
  const examTypeId = watch("exam_type_id");
  const type = watch("type");
  const correct = watch("correct");
  const options = watch("options");

  const close = () => {
    if (!disabled) onCloseAction();
  };

  const removeRow = (index: number) => {
    remove(index);
    if (correct === index) setValue("correct", -1);
    else if (correct > index) setValue("correct", correct - 1);
  };

  const confirmDelete = async () => {
    if (toDelete === null) return;
    const mcqId = options[toDelete]?.mcq_id;
    if (mcqId === undefined) return;
    setDeleting(true);
    try {
      await onDeleteOptionAction(mcqId);
      removeRow(toDelete);
      setToDelete(null);
    } catch {
      // the delete hook shows the error
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[95vw] md:max-w-140">
        <DialogHeader>
          <DialogTitle>{topic ? "Edit topic" : "Add topic"}</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) =>
            onSubmitAction({
              question: values.question,
              exam_type_id: Number(values.exam_type_id),
              ...(values.type === "mcq" && {
                mcq: values.options.map((o, i) => ({
                  ...(o.mcq_id !== undefined && { id: o.mcq_id }),
                  option: o.option,
                  is_correct: i === values.correct,
                })),
              }),
            }),
          )}
          className="space-y-6"
        >
          {!topic && (
            <div className="grid grid-cols-2 gap-2">
              {(["question", "mcq"] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  variant={type === value ? "default" : "outline"}
                  aria-pressed={type === value}
                  disabled={disabled}
                  onClick={() => setValue("type", value)}
                >
                  {value === "mcq" ? "Post an MCQ" : "Ask a question"}
                </Button>
              ))}
            </div>
          )}

          <TextInputField
            {...register("question")}
            label="Topic or question"
            placeholder="Enter the topic for discussion"
            error={errors.question?.message}
            disabled={disabled}
            textarea
            required
          />

          {type === "mcq" && (
            <fieldset disabled={disabled} className="space-y-2">
              <legend className="mb-2 text-sm font-medium">
                Options (select the correct one)
              </legend>

              {fields.map((field, i) => (
                <div key={field.id} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct"
                    aria-label={`Mark option ${i + 1} as correct`}
                    checked={correct === i}
                    onChange={() => setValue("correct", i)}
                    className="h-5 w-5 accent-primary"
                  />
                  <TextInputField
                    {...register(`options.${i}.option`)}
                    aria-label={`Option ${i + 1}`}
                    placeholder={`Option ${i + 1}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove option ${i + 1}`}
                    disabled={fields.length <= MIN_OPTIONS}
                    onClick={() =>
                      options[i]?.mcq_id !== undefined
                        ? setToDelete(i)
                        : removeRow(i)
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              {fields.length < MAX_OPTIONS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ option: "" })}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add option
                </Button>
              )}

              {errors.correct && (
                <p role="alert" className="text-sm text-red-500">
                  {errors.correct.message}
                </p>
              )}
            </fieldset>
          )}

          <SearchInfiniteSelectField
            label="Exam type"
            placeholder="Select an exam type"
            searchPlaceholder="Search exam types..."
            queryKey="exam-types"
            perPage={20}
            required
            disabled={disabled}
            value={examTypeId}
            onChangeAction={(value) =>
              setValue("exam_type_id", String(value), { shouldValidate: true })
            }
            initialSelected={
              topic?.exam_type
                ? {
                    value: String(topic.exam_type.id),
                    label: topic.exam_type.name,
                  }
                : null
            }
            error={errors.exam_type_id?.message}
            fetchPage={fetchExamTypes}
            mapItem={(t: any) => ({ value: String(t.id), label: t.name })}
          />

          <DialogFooter className="border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={disabled}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={disabled}>
              {disabled && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {topic ? "Save changes" : "Post topic"}
            </Button>
          </DialogFooter>
        </form>

        <Dialog
          open={toDelete !== null}
          onOpenChange={(value) => !value && !deleting && setToDelete(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete this option?</DialogTitle>
              <DialogDescription>
                It will be permanently deleted, even if you don’t save your
                other changes.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                disabled={deleting}
                onClick={() => setToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}
