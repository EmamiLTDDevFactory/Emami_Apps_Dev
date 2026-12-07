/**
 * Delete a nominee that is already saved on the policy. Needs the ZCL_MEDI_BL change in sap/README.md ("Delete saved nominees")
 * imported on the SAP system the app talks to; where it is not imported SAP keeps every saved nominee, so build that environment with this false.
 * DEV (hub NGD -> EDS): on, class active in EDSK9B0EXQ. PRD (NWP): keep false until EDSK9B0EXQ is released and imported there.
 */
export const DELETE_SAVED_NOMINEES = true;
