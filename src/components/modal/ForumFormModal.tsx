"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import TextInputField from "../field/TextInputField";
import SearchInfiniteSelectField from "../field/SearchInfiniteSelectField";
import { examTypeService } from "@/service/examTypes.service";

const schema = z.object({
  question: z.string().trim().min(1, "Question is required"),
  exam_type_id: z.string().min(1, "Select an exam type"),
});

type FormState = z.infer<typeof schema>;

export interface ForumFormValues {
  question: string;
  exam_type_id: number;
}

interface ForumFormModalProps {
  open: boolean;
  topic: {
    question: string;
    exam_type_id: string;
    exam_type: { id: number; name: string } | null;
  } | null;
  onCloseAction: () => void;
  onSubmitAction: (data: ForumFormValues) => Promise<void> | void;
  isLoading?: boolean;
}

export function ForumFormModal({
  open,
  topic,
  onCloseAction,
  onSubmitAction,
  isLoading = false,
}: ForumFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormState>({
    resolver: zodResolver(schema),
    defaultValues: { question: "", exam_type_id: "" },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      question: topic?.question ?? "",
      exam_type_id: topic ? String(topic.exam_type_id) : "",
    });
  }, [open, topic, reset]);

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

  const disabled = isSubmitting || isLoading;
  const examTypeId = watch("exam_type_id");

  const close = () => {
    if (!disabled) onCloseAction();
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
            }),
          )}
          className="space-y-6"
        >
          <TextInputField
            {...register("question")}
            label="Topic or question"
            placeholder="Enter the topic for discussion"
            error={errors.question?.message}
            disabled={disabled}
            textarea
            required
          />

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
      </DialogContent>
    </Dialog>
  );
}
