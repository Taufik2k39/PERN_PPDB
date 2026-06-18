import XLSX from "xlsx";

const toSafeSheetName = (name) => {
	const raw = String(name || "Sheet1");
	const sanitized = raw.replace(/[\\/?*\[\]:]/g, " ").trim();
	return (sanitized || "Sheet1").slice(0, 31);
};

const toExcelBuffer = (rows, sheetName = "Data") => {
	const worksheet = XLSX.utils.json_to_sheet(Array.isArray(rows) ? rows : []);
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(workbook, worksheet, toSafeSheetName(sheetName));
	return XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
};

const todayStamp = () => {
	const now = new Date();
	const yyyy = now.getFullYear();
	const mm = String(now.getMonth() + 1).padStart(2, "0");
	const dd = String(now.getDate()).padStart(2, "0");
	return `${yyyy}-${mm}-${dd}`;
};

export const sendExcel = (res, rows, options = {}) => {
	const {
		sheetName = "Data",
		filePrefix = "export",
		fallbackMessage = "Tidak ada data",
	} = options;

	const dataRows = Array.isArray(rows) && rows.length > 0 ? rows : [{ info: fallbackMessage }];
	const fileName = `${filePrefix}-${todayStamp()}.xlsx`;
	const buffer = toExcelBuffer(dataRows, sheetName);

	res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
	res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
	return res.send(buffer);
};
