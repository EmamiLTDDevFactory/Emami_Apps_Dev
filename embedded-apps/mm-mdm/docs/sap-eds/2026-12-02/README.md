# 02.12.2026 fixes on EDS (transport EDSK9B0EAU, task EDSK9B0ER7) - DEV only, no Web Dynpro object touched

1. ZCL_MM_MDM_WORKFLOW->submit: only the initiator's OWN open step (level L0, work item of the submitting user) is ever completed.
   Before, step 0 ("continue an earlier submit") completed ANY ready step of the request's workflow, so a repeated Submit could pass
   L1 and L2 as the initiator, closing L2 through COMPLETE without the poster (request 26733: L2 completed 14:57, no material).
   A running workflow whose open step belongs to a reviewer / approver now answers "already in approval" instead of starting a new one.
   Step 3 waits up to 10 s for SAP to create the initiator step after the start (the start is asynchronous), instead of completing the
   workflow item itself - that was the false "S Task started under work item ID ... (In Process)" error.
2. MAIN_VIEW: the initiator's first creation page is a view of material creation (MC) in Workflow maintenance (ZCL_MM_MDM_ADM_WF:
   value list, descriptions, save check). Not added to /INOWITS/MDM_V_N. Stored in /INOWITS/WF_LVL like any view; the Web Dynpro reads
   those rows only against a request's selected views (/INOWITS/M_SELV), which never contain MAIN_VIEW.
   Submit (MC): where a combination has initiator (L0) views maintained, MAIN_VIEW must be active at L0; combinations without L0 views as before.
