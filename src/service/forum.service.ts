import { GetParams } from "@/config/app-constant";
import HttpServices from "./http.service";
import { ForumFormValues } from "@/components/modal/ForumFormModal";

class ForumService extends HttpServices {
  async getAllForums(params?: GetParams) {
    try {
      const response = await this.getRequest({
        url: "/admin/forum/questions",
        config: { auth: true, params },
      });
      return response?.data;
    } catch (error) {
      console.error(`Error fetching forums: ${error}`);
      throw error;
    }
  }

  async createTopic(data: ForumFormValues) {
    try {
      const response = await this.postRequest({
        url: "/admin/forum/questions",
        config: { auth: true },
        data,
      });
      return response?.data;
    } catch (error) {
      console.error(`Error creating forum: ${error}`);
      throw error;
    }
  }

  async updateTopic(id: number, data: ForumFormValues) {
    try {
      const response = await this.putRequest({
        url: `/admin/forum/questions/${id}`,
        config: { auth: true },
        data,
      });
      return response?.data;
    } catch (error) {
      console.error(`Error updating forum: ${error}`);
      throw error;
    }
  }

  async deleteForum(id: number) {
    try {
      const response = await this.deleteRequest({
        url: `/admin/forum/questions/${id}`,
        config: { auth: true },
      });
      return response?.data;
    } catch (error) {
      console.error(`Error deleting forum: ${error}`);
      throw error;
    }
  }

  async deleteMcqOption(id: number) {
    try {
      const response = await this.deleteRequest({
        url: `/admin/deletemcq/${id}`,
        config: {
          auth: true,
        },
      });
      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  async getDiscussionEngagement(id: number, params?: GetParams) {
    try {
      const response = await this.getRequest({
        url: `/admin/forum/questions/${id}/engagement`,
        config: { auth: true, params },
      });
      return response?.data;
    } catch (error) {
      console.error(`Error fetching discussion engagement: ${error}`);
      throw error;
    }
  }

  //forum-reports
  async getAllForumReports(params?: GetParams) {
    try {
      const response = await this.getRequest({
        url: "/admin/forum-question-report",
        config: { auth: true, params },
      });
      return response?.data;
    } catch (error) {
      console.error(`Error fetching forum reports: ${error}`);
      throw error;
    }
  }

  async deleteForumReportContent(id: number) {
    try {
      const response = await this.deleteRequest({
        url: `/admin/forum-question-report/${id}`,
        config: { auth: true },
      });
      return response?.data;
    } catch (error) {
      console.error(`Error deleting forum content: ${error}`);
      throw error;
    }
  }

  //blocked-user
  async getAllBlockedUsers(params?: GetParams) {
    try {
      const response = await this.getRequest({
        url: "/admin/blocked-users",
        config: { auth: true, params },
      });
      return response;
    } catch (error) {
      console.error(`Error fetching blocked users: ${error}`);
      throw error;
    }
  }
}

const forumService = new ForumService();
export default forumService;
