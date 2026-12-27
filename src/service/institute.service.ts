import { PageParams } from "@/config/app-constant";
import HttpService from "@/service/http.service";

class InstituteService extends HttpService {
    async getAllInstitutes(params?: PageParams) {
        try {
            return await this.getRequest({
                url: "/admin/institutes",
                config: {
                    params,
                    auth: true,
                },
            });
        } catch (error) {
            console.error("Error fetching institutes:", error);
            throw error;
        }
    }

    async approveInstitute(id: number) {
        try {
            return await this.postRequest({
                url: `/admin/institutes/${id}/approve`,
                config: { auth: true },
            });
        } catch (error) {
            console.error("Error approving institute:", error);
            throw error;
        }
    }

    async toggleStatus(id: number) {
        try {
            return await this.postRequest({
                url: `/admin/institutes/${id}/toggle-status`,
                config: { auth: true },
            });
        } catch (error) {
            console.error("Error toggling institute status:", error);
            throw error;
        }
    }

    async deleteInstitute(id: number) {
        try {
            return await this.deleteRequest({
                url: `/admin/institutes/${id}`,
                config: { auth: true },
            });
        } catch (error) {
            console.error("Error deleting institute:", error);
            throw error;
        }
    }

    async bulkDeleteInstitutes(ids: number[]) {
        try {
            return await this.postRequest({
                url: "/admin/institutes/bulk-delete",
                data: { ids },
                config: { auth: true },
            });
        } catch (error) {
            console.error("Error bulk deleting institutes:", error);
            throw error;
        }
    }
}

export const instituteService = new InstituteService();
