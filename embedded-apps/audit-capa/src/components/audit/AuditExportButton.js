import { useState } from "react";
import {
    Button,
    CircularProgress,
    IconButton,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Tooltip,
} from "@mui/material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import TableChartIcon from "@mui/icons-material/TableChart";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

import { getAudit, getCAPAs } from "../../utils/storage";
import {
    exportAuditExcel,
    exportAuditPdf,
} from "../../utils/auditReportExport";
import { showMessage } from "../../context/MessageContext";

// "Export" control for ONE audit: Excel (.xlsx) or PDF report.
// The audit and its CAPAs are re-read from the server at click time, so the
// file always matches what is saved (not a stale list row).
//   variant="icon"   compact icon for a table row
//   variant="button" labelled button for a page header
export default function AuditExportButton({
    auditId,
    variant = "icon",
    size = "medium",
}) {
    const [anchor, setAnchor] = useState(null);
    const [busy, setBusy] = useState(false);

    const run = async (kind) => {
        setAnchor(null);
        setBusy(true);

        try {
            const [audit, capas] = await Promise.all([
                getAudit(auditId),
                getCAPAs(auditId),
            ]);

            if (!audit) {
                throw new Error("Audit not found.");
            }

            if (kind === "excel") {
                await exportAuditExcel(audit, capas);
            } else {
                await exportAuditPdf(audit, capas);
            }
        } catch (error) {
            console.error("Audit report export failed:", error);
            showMessage(
                error?.message || "Unable to export the audit report.",
                "error"
            );
        } finally {
            setBusy(false);
        }
    };

    const open = (event) => {
        event.stopPropagation();
        setAnchor(event.currentTarget);
    };

    return (
        <>
            {variant === "button" ? (
                <Button
                    variant="outlined"
                    size={size}
                    onClick={open}
                    disabled={busy}
                    startIcon={
                        busy ? (
                            <CircularProgress size={16} />
                        ) : (
                            <FileDownloadIcon />
                        )
                    }
                >
                    Export Report
                </Button>
            ) : (
                <Tooltip title="Export Audit Report (Excel / PDF)">
                    <span>
                        <IconButton
                            size={size}
                            color="primary"
                            onClick={open}
                            disabled={busy}
                        >
                            {busy ? (
                                <CircularProgress size={20} />
                            ) : (
                                <FileDownloadIcon />
                            )}
                        </IconButton>
                    </span>
                </Tooltip>
            )}

            <Menu
                anchorEl={anchor}
                open={Boolean(anchor)}
                onClose={() => setAnchor(null)}
            >
                <MenuItem onClick={() => run("excel")}>
                    <ListItemIcon>
                        <TableChartIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Excel (.xlsx)</ListItemText>
                </MenuItem>
                <MenuItem onClick={() => run("pdf")}>
                    <ListItemIcon>
                        <PictureAsPdfIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>PDF</ListItemText>
                </MenuItem>
            </Menu>
        </>
    );
}
