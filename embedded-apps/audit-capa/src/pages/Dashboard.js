import { Typography, Card, CardContent } from "@mui/material";
// import KPIBox from "../components/dashboard/KPIBox";
// import dashboardData from "../data/dashboardData";
// import audits from "../data/audits";
import { useAppContext } from "../context/AppContext";
import { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import { DataGrid } from "@mui/x-data-grid";
import { getCAPAs } from "../utils/storage";
import AuditTable from "../components/audit/AuditTable";
// import AssessmentIcon from "@mui/icons-material/Assessment";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
// import TaskIcon from "@mui/icons-material/Task";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AssignmentLateIcon from "@mui/icons-material/AssignmentLate";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
// import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import DashboardIcon from "@mui/icons-material/Dashboard";
import { KpiSegment, KpiBar } from "../components/common/KpiBar";
// import ComplianceChart
//     from "../components/dashboard/ComplianceChart";
// import AuditStatusChart
//     from "../components/dashboard/AuditStatusChart";

// import {
//     complianceTrend,
//     auditStatusData,
// }
//     from "../data/dashboardCharts";

// const totalAudits =
//     audits.length;
// const openAudits =
//     audits.filter(
//         (a) =>
//             a.status === "Open"
//     ).length;
export default function Dashboard() {

    // Deactivated audits (and their CAPAs) are left out of every dashboard count.
    const { audits: allAudits } = useAppContext();
    const audits = allAudits.filter((audit) => audit.isActive !== false);
    const inactiveAuditIds = new Set(
        allAudits
            .filter((audit) => audit.isActive === false)
            .map((audit) => audit.id)
    );
    const totalAudits =
        audits.length;

    const [selectedFilter, setSelectedFilter] =
        useState("All");

    const [dashboardView, setDashboardView] =
        useState("AUDITS");

    const [selectedCAPAFilter, setSelectedCAPAFilter] =
        useState("All");

    // const openAudits =
    //     audits.filter(
    //         (audit) =>
    //             audit.status === "Open"
    //     ).length;

    const openAudits =
        audits.filter(
            (audit) =>
                ["Open", "Rework Required"].includes(audit.status)
        ).length;

    // Desktop audits now follow the Onsite flow; hides the legacy "Under Review" tile.
    const SHOW_SELF_ASSESSMENT_KPIS = false;

    const underReviewAudits =
        audits.filter(
            a =>
                [
                    "Self Assessment Submitted",
                    "Under Review"
                ].includes(a.status)
        ).length;

    // Same statuses as the "In Progress" list filter below, so the tiles
    // Open + In Progress + CAPA Open + Closed add up to Total Audits.
    const inProgressAudits =
        audits.filter(
            a =>
                [
                    "In Progress",
                    "Self Assessment Submitted",
                    "Under Review"
                ].includes(a.status)
        ).length;

    const capaOpenAudits =
        audits.filter(
            a =>
                a.status === "CAPA Open"
        ).length;


    // const inProgressAudits =
    //     audits.filter(
    //         (audit) =>
    //             audit.status ===
    //             "In Progress"
    //     ).length;
    // not used.
    // const inProgressAudits =
    //     audits.filter(
    //         (audit) =>
    //             [
    //                 "In Progress",
    //                 "Self Assessment Submitted",
    //                 "Under Review"
    //             ].includes(audit.status)
    //     ).length;

    // const completedAudits =
    //     audits.filter(
    //         (audit) =>
    //             audit.status ===
    //             "Completed"
    //     ).length;
    // const completedAudits =
    //     audits.filter(
    //         (audit) =>
    //             [
    //                 "CAPA Open",
    //                 "Completed"
    //             ].includes(audit.status)
    //     ).length;

    const closedAudits =
        audits.filter(
            (audit) =>
                audit.status ===
                "Closed"
        ).length;

    const [capaRecords, setCapaRecords] = useState([]);



    // useEffect(() => {
    //     getCAPAs()
    //         .then(setCapaRecords)
    //         .catch((error) => console.error("Unable to load CAPAs:", error));
    // }, []);

    useEffect(() => {
        getCAPAs()
            .then(setCapaRecords)
            .catch((error) =>
                console.error("Unable to load CAPAs:", error)
            );
    }, [allAudits]);

    // const openCAPA =
    //     capaRecords.filter(
    //         c => c.status === "Open"
    //     ).length;

    const safeCapaRecords =
        Array.isArray(capaRecords)
            ? capaRecords.filter(
                (capa) => !inactiveAuditIds.has(capa.auditId)
            )
            : [];

    // const totalCAPA =
    //     safeCapaRecords.length;

    // const openCAPA =
    //     safeCapaRecords.filter(
    //         c => c.status === "Open"
    //     ).length;

    const openCAPA =
        safeCapaRecords.filter(
            c =>
                c.status === "Open" ||
                c.status === "Sent Back"
        ).length;

    const inProgressCAPA =
        safeCapaRecords.filter(
            c => c.status === "In Progress"
        ).length;

    const closedCAPA =
        safeCapaRecords.filter(
            c => c.status === "Closed"
        ).length;

    // Cancelled (added) CAPAs are kept for the record but not counted.
    const totalCAPA =
        safeCapaRecords.filter(
            c => c.status !== "Cancelled"
        ).length;

    // const inProgressCAPA =
    //     capaRecords.filter(
    //         (c) => c.status === "In Progress"
    //     ).length;

    // const closedCAPA =
    //     capaRecords.filter(
    //         (c) => c.status === "Closed"
    //     ).length;

    const overdueAudits =
        audits.filter(a => {
            if (!a.dueDate) return false;

            return new Date(a.dueDate) <
                new Date() &&
                // a.status !== "Closed";
                !["Closed", "CAPA Open"]
                    .includes(a.status)
        }).length;

    // const averageCompliance =
    //     audits.length > 0
    //         ? (
    //             audits.reduce(
    //                 (sum, audit) =>
    //                     sum +
    //                     (audit.compliance ||
    //                         0),
    //                 0
    //             ) / audits.length
    //         ).toFixed(2)
    //         : 0;

    // const filteredAudits =
    //     audits.filter((audit) => {

    //         if (
    //             selectedFilter === "All"
    //         )
    //             return true;

    //         return (
    //             audit.status ===
    //             selectedFilter
    //         );
    //     });

    let filteredAudits = audits;

    switch (selectedFilter) {

        // case "Open":
        //     filteredAudits =
        //         audits.filter(
        //             (audit) =>
        //                 audit.status === "Open"
        //         );
        //     break;
        case "Open":
            filteredAudits =
                audits.filter(
                    (audit) =>
                        ["Open", "Rework Required"]
                            .includes(audit.status)
                );
            break;

        // case "In Progress":
        //     filteredAudits =
        //         audits.filter(
        //             (audit) =>
        //                 audit.status === "In Progress"
        //         );
        //     break;
        case "In Progress":
            filteredAudits =
                audits.filter(
                    (audit) =>
                        [
                            "In Progress",
                            "Self Assessment Submitted",
                            "Under Review"
                        ].includes(audit.status)
                );
            break;

        case "Under Review":
            filteredAudits =
                audits.filter(
                    audit =>
                        [
                            "Self Assessment Submitted",
                            "Under Review"
                        ].includes(audit.status)
                );
            break;

        case "Closed":
            filteredAudits =
                audits.filter(
                    (audit) =>
                        audit.status === "Closed"
                );
            break;

        case "Open CAPA":
            filteredAudits =
                audits.filter(
                    (audit) =>
                        audit.status === "CAPA Open"
                );
            break;

        // case "Completed":
        //     filteredAudits =
        //         audits.filter(
        //             (audit) =>
        //                 audit.status === "Completed"
        //         );
        //     break;
        case "Completed":
            filteredAudits =
                audits.filter(
                    (audit) =>
                        ["CAPA Open", "Completed"]
                            .includes(audit.status)
                );
            break;

        case "Overdue":
            filteredAudits =
                audits.filter((audit) => {

                    if (!audit.dueDate)
                        return false;

                    return (
                        new Date(audit.dueDate) <
                        new Date() &&
                        // audit.status !== "Closed"
                        // !["Closed"].includes(audit.status)
                        !["Closed", "CAPA Open"]
                            .includes(audit.status)
                    );
                });
            break;

        // case "Compliance":
        //     filteredAudits =
        //         [...audits].sort(
        //             (a, b) =>
        //                 (b.compliance || 0) -
        //                 (a.compliance || 0)
        //         );
        //     break;

        default:
            filteredAudits = audits;
    }

    const filteredCAPAs =
        safeCapaRecords.filter((capa) => {

            if (selectedCAPAFilter === "All") {
                return capa.status !== "Cancelled";
            }

            if (selectedCAPAFilter === "Open") {
                return (
                    capa.status === "Open" ||
                    capa.status === "Sent Back"
                );
            }

            if (selectedCAPAFilter === "In Progress") {
                return capa.status === "In Progress";
            }

            if (selectedCAPAFilter === "Closed") {
                return capa.status === "Closed";
            }

            return true;
        });

    const capaColumns = [
        {
            field: "capaNo",
            headerName: "CAPA Number",
            flex: 1,
        },
        {
            field: "observationArea",
            headerName: "Area",
            flex: 1,
        },
        {
            field: "observation",
            headerName: "Observation",
            flex: 2,
        },
        {
            field: "status",
            headerName: "Status",
            flex: 1,
        },
    ];




    return (
        <Box
            sx={{
                maxWidth: 1400,
                mx: "auto",
            }}
        >
            {/* <Typography
                variant="h4"
                gutterBottom
            >
                Audit & CAPA Dashboard
            </Typography> */}

            {/* <Box
                sx={{
                    mb: 3,
                }}
            >
                <Typography
                    variant="h4"
                    fontWeight={700}
                >
                    Quality Management System Dashboard
                </Typography>

                <Typography
                    color="text.secondary"
                >
                    Overview of audits, CAPA findings and compliance performance.
                </Typography>
            </Box> */}

            <Card
                sx={{
                    mb: 3,
                    // background:
                    //     "linear-gradient(135deg,#2563EB,#60A5FA)",
                    background: "linear-gradient(135deg,#3730A3,#7C3AED)",
                    // background:
                    //     "linear-gradient(135deg,#1565c0,#42a5f5)",
                    color: "white",
                    borderRadius: 2,
                }}
            >
                <CardContent>
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 3,
                        }}
                    >
                        <Box
                            sx={{
                                width: 110,
                                height: 90,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "#fff",
                                borderRadius: 2,
                                p: 1,
                                boxShadow:
                                    "0px 4px 12px rgba(0,0,0,0.15)",
                            }}
                        >
                            <DashboardIcon sx={{ fontSize: 44, color: "#7C3AED" }} />
                        </Box>
                        <Box>
                            <Typography variant="h4">
                                Dashboard
                            </Typography>

                            <Typography>
                                Overview of audits, CAPA findings and compliance performance
                            </Typography>
                        </Box>
                    </Box>
                </CardContent>
            </Card>

            <Typography
                variant="h6"
                fontWeight={700}
                sx={{
                    mt: 2,
                    mb: 2,
                    color: "#1E293B",
                }}
            >
                Audit Overview
            </Typography>

            <KpiBar>
                <KpiSegment
                    label="Total Audits"
                    value={totalAudits}
                    color="#2563EB"
                    icon={<AssignmentTurnedInIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "All"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("All");
                    }}
                />

                <KpiSegment
                    label="Open Audits"
                    value={openAudits}
                    color="#F59E0B"
                    icon={<AssignmentLateIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "Open"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("Open");
                    }}
                />

                <KpiSegment
                    label="In Progress"
                    value={inProgressAudits}
                    color="#06B6D4"
                    icon={<AutorenewIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "In Progress"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("In Progress");
                    }}
                />

                {/* "Under Review" is a legacy Desktop self-assessment status — hidden now that
                    Desktop audits run the Onsite flow. */}
                {SHOW_SELF_ASSESSMENT_KPIS && (
                    <KpiSegment
                        label="Under Review"
                        value={underReviewAudits}
                        color="#06B6D4"
                        icon={<AutorenewIcon fontSize="small" />}
                        active={dashboardView === "AUDITS" && selectedFilter === "Under Review"}
                        onClick={() => {
                            setDashboardView("AUDITS");
                            setSelectedFilter("Under Review");
                        }}
                    />
                )}

                <KpiSegment
                    label="CAPA Open Audits"
                    value={capaOpenAudits}
                    color="#8B5CF6"
                    icon={<TaskAltIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "Open CAPA"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("Open CAPA");
                    }}
                />

                <KpiSegment
                    label="Closed"
                    value={closedAudits}
                    color="#22C55E"
                    icon={<CheckCircleIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "Closed"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("Closed");
                    }}
                />

                <KpiSegment
                    label="Overdue"
                    value={overdueAudits}
                    color="#EF4444"
                    icon={<ReportProblemIcon fontSize="small" />}
                    active={dashboardView === "AUDITS" && selectedFilter === "Overdue"}
                    onClick={() => {
                        setDashboardView("AUDITS");
                        setSelectedFilter("Overdue");
                    }}
                    isLast
                />
            </KpiBar>

            <Typography
                variant="h6"
                fontWeight={700}
                sx={{
                    mt: 4,
                    mb: 2,
                    color: "#1E293B",
                }}
            >
                CAPA Overview
            </Typography>

            <KpiBar>
                <KpiSegment
                    label="Total CAPA"
                    value={totalCAPA}
                    color="#7C3AED"
                    icon={<TaskAltIcon fontSize="small" />}
                    active={dashboardView === "CAPA" && selectedCAPAFilter === "All"}
                    onClick={() => {
                        setDashboardView("CAPA");
                        setSelectedCAPAFilter("All");
                    }}
                />

                <KpiSegment
                    label="Open CAPA"
                    value={openCAPA}
                    color="#DC2626"
                    icon={<WarningAmberIcon fontSize="small" />}
                    active={dashboardView === "CAPA" && selectedCAPAFilter === "Open"}
                    onClick={() => {
                        setDashboardView("CAPA");
                        setSelectedCAPAFilter("Open");
                    }}
                />

                <KpiSegment
                    label="In Progress CAPA"
                    value={inProgressCAPA}
                    color="#06B6D4"
                    icon={<AutorenewIcon fontSize="small" />}
                    active={dashboardView === "CAPA" && selectedCAPAFilter === "In Progress"}
                    onClick={() => {
                        setDashboardView("CAPA");
                        setSelectedCAPAFilter("In Progress");
                    }}
                />

                <KpiSegment
                    label="Closed CAPA"
                    value={closedCAPA}
                    color="#22C55E"
                    icon={<CheckCircleIcon fontSize="small" />}
                    active={dashboardView === "CAPA" && selectedCAPAFilter === "Closed"}
                    onClick={() => {
                        setDashboardView("CAPA");
                        setSelectedCAPAFilter("Closed");
                    }}
                    isLast
                />
            </KpiBar>

            {/* <Grid item xs={12} md={2}>
                    <Box
                        // onClick={() =>
                        // setSelectedFilter(
                        //     "Closed"
                        // )
                        onClick={() => {
                            setDashboardView("AUDITS");
                            setSelectedFilter("Closed");
                        }}


                        sx={{
                            cursor: "pointer",
                        }}
                    >
                        <KpiCard
                            title="Closed Audits"
                            value={closedAudits}
                            color="#43a047"
                            icon={
                                <CheckCircleIcon fontSize="large" />
                            }
                        />
                    </Box>
                </Grid> */}

            {/* <Grid item xs={12} md={3}>
                    <Box
                        sx={{ cursor: "pointer" }}
                        // onClick={() =>
                        //     setSelectedFilter(
                        //         "Compliance"
                        //     )
                        onClick={() => {
                            setDashboardView("AUDITS");
                            setSelectedFilter("Compliance");
                        }
                        }
                    >
                        <KpiCard
                            title="Compliance"
                            value={`${averageCompliance}%`}
                            color="#43a047"
                            icon={
                                <CheckCircleIcon fontSize="large" />
                            }
                        />
                    </Box> */}
            {/* <KpiCard
                        title="Compliance"
                        value={`${averageCompliance}%`}
                        color="#43a047"
                        icon={<CheckCircleIcon fontSize="large" />}
                    /> */}
            {/* </Grid> */}
            {/* </Grid> */}
            {/* <AuditTable audits={audits} /> */}

            {/* <Grid container spacing={3} sx={{ mt: 2 }}>
                <Grid item xs={12} md={6}>
                    <Card
                        sx={{
                            height: 180,
                            boxShadow: 3,
                        }}
                    >
                        <CardContent>
                            <Typography variant="h6">
                                Recent Audits
                            </Typography>

                            <Typography>
                                Delhi Depot Audit
                            </Typography>

                            <Typography>
                                Kolkata Desktop Audit
                            </Typography>

                            <Typography>
                                Mumbai Depot Audit
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                    <Card
                        sx={{
                            height: 180,
                            boxShadow: 3,
                        }}
                    >
                        <CardContent>
                            <Typography variant="h6">
                                Open CAPA
                            </Typography>

                            <Typography>
                                CAPA/F01/08/26/0001
                            </Typography>

                            <Typography>
                                CAPA/F02/08/26/0002
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid> */}

            {/* <Grid
                container
                spacing={3}
                sx={{ mt: 2 }}
            >
                <Grid
                    item
                    xs={12}
                    md={8}
                >
                    <Card>
                        <CardContent>
                            <Typography
                                variant="h6"
                                gutterBottom
                            >
                                Compliance Trend
                            </Typography>

                            <ComplianceChart
                                data={complianceTrend}
                            />
                        </CardContent>
                    </Card>
                </Grid>

                <Grid
                    item
                    xs={12}
                    md={4}
                >
                    <Card>
                        <CardContent>
                            <Typography
                                variant="h6"
                                gutterBottom
                            >
                                Audit Status
                            </Typography>

                            <AuditStatusChart
                                data={auditStatusData}
                            />
                        </CardContent>
                    </Card>
                </Grid>
            </Grid> */}

            <Card sx={{ mt: 3 }}>
                <CardContent>
                    <Typography
                        variant="h6"
                        gutterBottom
                    >
                        {dashboardView === "AUDITS"
                            ? "Recent Audit Transactions"
                            : `${selectedCAPAFilter} CAPA Records`}
                    </Typography>


                    {/* <Typography
                        variant="h6"
                        gutterBottom
                    >
                        Recent Audit Transactions
                    </Typography> */}
                    {/* <Typography
                        color="primary"
                        sx={{ mb: 2 }}
                    >
                        Showing:
                        {" "}
                        <strong>
                            {selectedFilter}
                        </strong>
                        {" "}
                        Audits
                    </Typography> */}
                    <Typography
                        color="primary"
                        sx={{
                            mb: 2,
                            fontWeight: 600,
                        }}
                    >
                        {/* {dashboardView === "AUDITS"
                            ? `Showing ${selectedFilter} Audits`
                            : `Showing ${selectedCAPAFilter} CAPA Records`} */}
                        {dashboardView === "AUDITS"
                            ? `Showing ${selectedFilter} Audits (${filteredAudits.length})`
                            : `Showing ${selectedCAPAFilter} CAPA Records (${filteredCAPAs.length})`}
                    </Typography>
                    {/* <Typography
                        sx={{
                            mb: 2,
                            fontWeight: 600,
                            color: "#2563EB",
                        }}
                    >
                        Showing :
                        {" "}
                        {selectedFilter}
                    </Typography> */}


                    {dashboardView === "AUDITS" ? (
                        <AuditTable
                            audits={filteredAudits}
                        />
                    ) : (
                        <div
                            style={{
                                height: 500,
                                width: "100%",
                            }}
                        >
                            <DataGrid
                                // rows={capaRecords.filter(
                                //     (capa) =>
                                //         capa.status === "Open"
                                // )}
                                // rows={safeCapaRecords.filter(
                                //     capa => capa.status === "Open"
                                // )}

                                rows={filteredCAPAs}
                                // rows={safeCapaRecords.filter(
                                //     capa =>
                                //         capa.status === "Open" ||
                                //         capa.status === "Sent Back"
                                // )}
                                columns={capaColumns}
                                pageSizeOptions={[5, 10]}
                                disableRowSelectionOnClick
                            />
                        </div>
                    )}

                    {/* <AuditTable
                        audits={filteredAudits}
                    /> */}

                    {/* <AuditTable audits={audits} /> */}

                </CardContent>
            </Card>
        </Box >
    );
}