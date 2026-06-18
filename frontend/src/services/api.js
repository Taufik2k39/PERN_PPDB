import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");
const AUTH_TOKEN_KEY = "ppdb_auth_token";
const AUTH_ROLE_KEY = "ppdb_auth_role";

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
	const token = getAuthToken();

	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}

	return config;
});

const getResponseData = (response) => response.data;

const decodeJwtPayload = (token) => {
	if (!token || typeof token !== "string") {
		return null;
	}

	try {
		const [, payload] = token.split(".");
		if (!payload) {
			return null;
		}

		const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
		const decodedPayload = atob(normalizedPayload);
		return JSON.parse(decodedPayload);
	} catch {
		return null;
	}
};

export const setAuthToken = (token) => {
	if (!token) {
		return;
	}

	localStorage.setItem(AUTH_TOKEN_KEY, token);

	const payload = decodeJwtPayload(token);
	if (payload?.role) {
		localStorage.setItem(AUTH_ROLE_KEY, payload.role);
	}
};

export const getAuthToken = () => localStorage.getItem(AUTH_TOKEN_KEY);

export const clearAuthToken = () => {
	localStorage.removeItem(AUTH_TOKEN_KEY);
	localStorage.removeItem(AUTH_ROLE_KEY);
};

export const getAuthRole = () => localStorage.getItem(AUTH_ROLE_KEY);

export const resolveAssetUrl = (pathOrUrl) => {
	if (!pathOrUrl || typeof pathOrUrl !== "string") {
		return "";
	}

	const cleanedValue = pathOrUrl.trim();
	if (!cleanedValue) {
		return "";
	}

	if (
		/^(https?:)?\/\//i.test(cleanedValue) ||
		cleanedValue.startsWith("data:") ||
		cleanedValue.startsWith("blob:")
	) {
		return cleanedValue;
	}

	const normalizedPath = cleanedValue.startsWith("/") ? cleanedValue : `/${cleanedValue}`;
	return `${API_ORIGIN}${normalizedPath}`;
};

const inferRoleFromToken = () => {
	const token = getAuthToken();
	const payload = decodeJwtPayload(token);
	return payload?.role || getAuthRole();
};

const isFormData = (payload) => typeof FormData !== "undefined" && payload instanceof FormData;

const requestConfigForPayload = (payload) => {
	if (isFormData(payload)) {
		return {
			headers: {
				"Content-Type": "multipart/form-data",
			},
		};
	}

	return undefined;
};

export const healthApi = {
	check: () => apiClient.get("/health").then(getResponseData),
};

export const authApi = {
	async me() {
		const role = inferRoleFromToken();

		if (role === "siswa") {
			return apiClient.get("/students/me").then(getResponseData);
		}

		if (role === "admin" || role === "administrator") {
			return apiClient.get("/admin/me").then(getResponseData);
		}

		try {
			return await apiClient.get("/admin/me").then(getResponseData);
		} catch {
			return apiClient.get("/students/me").then(getResponseData);
		}
	},
	logout() {
		clearAuthToken();
	},
};

export const studentApi = {
	signup: (payload) => apiClient.post("/students/signup/auth", payload).then(getResponseData),
	requestOtp: (payload) => apiClient.post("/students/request-otp", payload).then(getResponseData),
	verifyOtp: async (payload) => {
		const result = await apiClient.post("/students/verify-otp", payload).then(getResponseData);
		if (result?.token) {
			setAuthToken(result.token);
		}
		return result;
	},
	login: async (payload) => {
		const result = await apiClient.post("/students/login/auth", payload).then(getResponseData);
		if (result?.token) {
			setAuthToken(result.token);
		}
		return result;
	},
	me: () => apiClient.get("/students/me").then(getResponseData),
	list: (search = "") =>
		apiClient
			.get("/students", {
				params: search ? { search } : undefined,
			})
			.then(getResponseData),
	exportExcel: (search = "") =>
		apiClient.get("/students/export", {
			responseType: "blob",
			params: search ? { search } : undefined,
		}),
	show: (id) => apiClient.get(`/students/${id}`).then(getResponseData),
	updateMe: (payload) =>
		apiClient
			.put("/students/me/update", payload, requestConfigForPayload(payload))
			.then(getResponseData),
	removeMe: () => apiClient.delete("/students/me").then(getResponseData),
};

export const adminApi = {
	register: (payload) =>
		apiClient
			.post("/admin/register/auth", payload, requestConfigForPayload(payload))
			.then(getResponseData),
	login: async (payload) => {
		const result = await apiClient.post("/admin/login/auth", payload).then(getResponseData);
		if (result?.token) {
			setAuthToken(result.token);
		}
		return result;
	},
	me: () => apiClient.get("/admin/me").then(getResponseData),
	list: () => apiClient.get("/admin").then(getResponseData),
	show: (id) => apiClient.get(`/admin/${id}`).then(getResponseData),
	updateMe: (payload) =>
		apiClient
			.put("/admin/me/update", payload, requestConfigForPayload(payload))
			.then(getResponseData),
	update: (id, payload) =>
		apiClient
			.put(`/admin/${id}/update`, payload, requestConfigForPayload(payload))
			.then(getResponseData),
	removeMe: () => apiClient.delete("/admin/me").then(getResponseData),
};

export const schoolApi = {
	create: (payload) => apiClient.post("/schools", payload).then(getResponseData),
	index: () => apiClient.get("/schools").then(getResponseData),
	indexWithStats: () => apiClient.get("/schools/stats").then(getResponseData),
	exportExcel: () => apiClient.get("/schools/export", { responseType: "blob" }),
	show: (id) => apiClient.get(`/schools/${id}`).then(getResponseData),
	edit: (id) => apiClient.get(`/schools/${id}/edit`).then(getResponseData),
	update: (id, payload) => apiClient.put(`/schools/${id}/update`, payload).then(getResponseData),
	remove: (id) => apiClient.delete(`/schools/${id}`).then(getResponseData),
};

export const pathwayApi = {
	create: (payload) => apiClient.post("/pathways", payload).then(getResponseData),
	index: () => apiClient.get("/pathways").then(getResponseData),
	exportExcel: () => apiClient.get("/pathways/export", { responseType: "blob" }),
	edit: (id) => apiClient.get(`/pathways/${id}/edit`).then(getResponseData),
	update: (id, payload) => apiClient.put(`/pathways/${id}/update`, payload).then(getResponseData),
	remove: (id) => apiClient.delete(`/pathways/${id}`).then(getResponseData),
};

export const scoreApi = {
	create: (payload) => apiClient.post("/scores/create", payload).then(getResponseData),
	index: () => apiClient.get("/scores").then(getResponseData),
	exportExcel: () => apiClient.get("/scores/export", { responseType: "blob" }),
	edit: (id) => apiClient.get(`/scores/${id}/edit`).then(getResponseData),
	update: (id, payload) => apiClient.put(`/scores/${id}/update`, payload).then(getResponseData),
	remove: (id) => apiClient.delete(`/scores/${id}`).then(getResponseData),
};

export const statsApi = {
	getDashboardStats: () => apiClient.get("/dashboard/stats").then(getResponseData),
};

export const registrationApi = {
	create: (payload) => apiClient.post("/registrations/create", payload).then(getResponseData),
	index: (search = "") =>
		apiClient
			.get("/registrations", {
				params: search ? { search } : undefined,
			})
			.then(getResponseData),
	exportExcel: (search = "") =>
		apiClient.get("/registrations/export", {
			responseType: "blob",
			params: search ? { search } : undefined,
		}),
	show: (id) => apiClient.get(`/registrations/${id}`).then(getResponseData),
	update: (id, payload) => apiClient.put(`/registrations/${id}`, payload).then(getResponseData),
	remove: (id) => apiClient.delete(`/registrations/${id}`).then(getResponseData),
	confirm: (id) => apiClient.post(`/registrations/${id}/confirm`).then(getResponseData),
	accept: (id) => apiClient.post(`/registrations/${id}/accept`).then(getResponseData),
	reject: (id) => apiClient.post(`/registrations/${id}/reject`).then(getResponseData),
	downloadLetter: (id) =>
		apiClient.get(`/registrations/${id}/letter`, {
			responseType: "blob",
		}),
    // Search students by NISN or asal_sekolah
    searchStudents: (q) => apiClient.get(`/students/search`, { params: { q } }).then(getResponseData),
};

export { apiClient };

export default apiClient;
