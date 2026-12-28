import { GetParams } from "@/config/app-constant";
import forumService from "@/service/forum.service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const useGetAllForums = (params?: GetParams) => {
  return useQuery({
    queryKey: ["forums", params],
    queryFn: () => forumService.getAllForums(params),
  });
};

export const useGetDiscussionEngagement = (id?: number, params?: GetParams) => {
  return useQuery({
    queryKey: ["forum-engagement", id, params],
    queryFn: () => forumService.getDiscussionEngagement(id!, params),
    enabled: !!id,
  });
};

export const useCreateTopic = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { question: string; exam_type_id: number }) =>
      forumService.createTopic(data.question, data.exam_type_id),
    onSuccess: () => {
      toast.success("Topic created successfully");
      queryClient.invalidateQueries({ queryKey: ["forums"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to create topic");
    },
  });
};

export const useUpdateTopic = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      id: number;
      question: string;
      exam_type_id: number;
    }) => forumService.updateTopic(data.id, data.question, data.exam_type_id),
    onSuccess: () => {
      toast.success("Topic updated successfully");
      queryClient.invalidateQueries({ queryKey: ["forums"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to update topic");
    },
  });
};

export const useDeleteForum = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => forumService.deleteForum(id),
    onSuccess: () => {
      toast.success("Topic deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["forums"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to delete topic");
    },
  });
};

//forum-reports
export const useGetAllForumReports = (params?: GetParams) => {
  return useQuery({
    queryKey: ["forum-reports", params],
    queryFn: () => forumService.getAllForumReports(params),
  });
};

export const useDeleteForumReportContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => forumService.deleteForumReportContent(id),
    onSuccess: () => {
      toast.success("Forum report content deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["forum-reports"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to delete forum report content");
    },
  });
};

export const useGetAllBlockedUsers = (params?: GetParams) => {
  return useQuery({
    queryKey: ["blocked-users", params],
    queryFn: () => forumService.getAllBlockedUsers(params),
  });
};
