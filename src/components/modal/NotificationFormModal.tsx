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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import TextInputField from "../field/TextInputField";
import { SendNotificationPayload } from "@/service/notification.service";
import SearchInfiniteMultiSelectField from "../field/SearchInfiniteMultiSelectField";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { examTypeService } from "@/service/examTypes.service";

const schema = z
  .object({
    title: z.string().min(1, "Title is required").max(255),
    body: z.string().min(1, "Description is required").max(1000),
    audience: z.enum(["all", "exam_types"]),
    exam_type_id: z.array(z.string()),
    send_and_store: z.boolean(),
  })
  .superRefine((val, ctx) => {
    if (val.audience === "exam_types" && val.exam_type_id.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["exam_type_id"],
        message: "Select at least one exam type",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  title: "",
  body: "",
  audience: "all",
  exam_type_id: [],
  send_and_store: false,
};

interface NotificationFormModalProps {
  open: boolean;
  onCloseAction: () => void;
  onSubmitAction: (data: SendNotificationPayload) => Promise<void> | void;
  isLoading?: boolean;
}

export function NotificationFormModal({
  open,
  onCloseAction,
  onSubmitAction,
  isLoading = false,
}: NotificationFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULTS,
  });

  const audience = watch("audience");

  React.useEffect(() => {
    if (open) reset(DEFAULTS);
  }, [open, reset]);

  const fetchExamTypes = React.useCallback(
    async ({
      page,
      per_page,
      search,
    }: {
      page: number;
      per_page: number;
      search: string;
    }) => {
      const res: any = await examTypeService.getAllExamType({
        page,
        per_page,
        search,
      } as any);

      const payload = res?.data ?? res;
      const items = Array.isArray(payload)
        ? payload
        : (payload?.items ?? payload?.data ?? []);

      return {
        items,
        page: payload?.page ?? payload?.current_page ?? page,
        totalPage: payload?.total_page ?? payload?.last_page ?? 1,
      };
    },
    [],
  );

  const handleFormSubmit = async (values: FormValues) => {
    const toAll = values.audience === "all";
    await onSubmitAction({
      title: values.title,
      body: values.body,
      send_to_all: toAll,
      exam_type_id: toAll ? [] : values.exam_type_id.map(Number),
      send_and_store: values.send_and_store,
    });
  };

  const handleDialogChange = (value: boolean) => {
    if (!value && !isSubmitting && !isLoading) {
      reset(DEFAULTS);
      onCloseAction();
    }
  };

  const disabled = isSubmitting || isLoading;

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-y-auto sm:max-w-[95vw] md:max-w-140">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold sm:text-xl">
            Send Notification
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          <TextInputField
            {...register("title")}
            label="Title"
            placeholder="Enter notification title"
            error={errors.title?.message}
            disabled={disabled}
            required
          />

          <TextInputField
            {...register("body")}
            label="Description"
            placeholder="Enter notification message"
            error={errors.body?.message}
            disabled={disabled}
            textarea
            required
          />

          <div className="space-y-2">
            <Label>
              Send to <span className="text-red-500">*</span>
            </Label>
            <RadioGroup
              value={audience}
              onValueChange={(v) => {
                setValue("audience", v as "all" | "exam_types");
                if (v === "all")
                  setValue("exam_type_id", [], { shouldValidate: true });
              }}
              className="flex gap-6"
              disabled={disabled}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="all" id="aud-all" />
                <Label htmlFor="aud-all" className="cursor-pointer">
                  All users
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="exam_types" id="aud-exam" />
                <Label htmlFor="aud-exam" className="cursor-pointer">
                  Specific exam types
                </Label>
              </div>
            </RadioGroup>
          </div>

          {audience === "exam_types" && (
            <SearchInfiniteMultiSelectField
              label="Exam Types"
              placeholder="Select exam types"
              searchPlaceholder="Search exam types..."
              queryKey="exam-types"
              perPage={20}
              required
              disabled={disabled}
              value={watch("exam_type_id")}
              onValueChange={(vals) =>
                setValue("exam_type_id", vals, { shouldValidate: true })
              }
              error={errors.exam_type_id?.message}
              fetchPage={fetchExamTypes}
              mapItem={(t: any) => ({ value: String(t.id), label: t.name })}
            />
          )}

          <div className="flex items-center gap-2">
            <Checkbox
              id="send_and_store"
              checked={watch("send_and_store")}
              onCheckedChange={(checked) =>
                setValue("send_and_store", checked === true)
              }
              disabled={disabled}
            />
            <Label htmlFor="send_and_store" className="cursor-pointer text-sm">
              Also store in notification history
            </Label>
          </div>

          <DialogFooter className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleDialogChange(false)}
              disabled={disabled}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={disabled}>
              {disabled ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Notification"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
