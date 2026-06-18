import {
	getAcceptanceTrend,
	getAverageScoresBreakdown,
	getDashboardSummary,
	getRegistrationsByPathway,
	getRegistrationsBySchool,
	getRegistrationsByOrigin,
} from "../models/dashboardModel.js";

const isAdmin = (user) => user?.role === "administrator" || user?.role === "admin";

const getDashboardErrorResponse = (error) => {
	const dbConnectionErrors = ["ECONNREFUSED", "ENOTFOUND", "28P01", "3D000"];

	if (dbConnectionErrors.includes(error?.code)) {
		return {
			status: 503,
			message: "Database tidak tersedia. Periksa konfigurasi backend DB.",
		};
	}

	if (error?.code === "42P01") {
		return {
			status: 500,
			message: "Schema dashboard statistik belum siap.",
		};
	}

	return {
		status: 500,
		message: "Internal server error",
	};
};

export const getDashboardStats = async (req, res) => {
	try {
		if (!isAdmin(req.user)) {
			return res.status(403).json({ message: "Forbidden: hanya admin" });
		}

		const [
			summary,
			registrationsBySchool,
			registrationsByPathway,
			averageScores,
			acceptanceTrend,
			registrationsByOrigin,
		] = await Promise.all([
			getDashboardSummary(),
			getRegistrationsBySchool(),
			getRegistrationsByPathway(),
			getAverageScoresBreakdown(),
			getAcceptanceTrend(),
			getRegistrationsByOrigin(),
		]);

		return res.json({
			totalRegistrations: Number(summary?.total_registrations || 0),
			acceptedRegistrations: Number(summary?.accepted_registrations || 0),
			rejectedRegistrations: Number(summary?.rejected_registrations || 0),
			pendingRegistrations: Number(summary?.pending_registrations || 0),
			acceptanceRate: Number(summary?.acceptance_rate || 0),
			overallAverageScore: Number(summary?.overall_average_score || 0),
			registrationsBySchool: registrationsBySchool.map((item) => ({
				name: item.name,
				registrationCount: Number(item.registration_count || 0),
			})),
			registrationsByPathway: registrationsByPathway.map((item) => ({
				name: item.name,
				registrationCount: Number(item.registration_count || 0),
			})),
			registrationsByOrigin: registrationsByOrigin.map((item) => ({
				name: item.origin,
				registrationCount: Number(item.registration_count || 0),
			})),
			averageScores,
			acceptanceTrend,
			refreshedAt: new Date().toISOString(),
		});
	} catch (error) {
		console.error("Get dashboard stats error:", error);
		const parsedError = getDashboardErrorResponse(error);
		return res.status(parsedError.status).json({ message: parsedError.message });
	}
};