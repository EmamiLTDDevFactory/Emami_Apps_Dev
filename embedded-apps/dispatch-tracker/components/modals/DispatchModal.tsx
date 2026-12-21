import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { fd, fmtCw, isoDate, sfloat, todayDate, toDate } from '@/lib/format';
import { ApiError, getRouteDetails, getTransporters, postDispatch } from '@/lib/api';
import { useData } from '@/contexts/DataContext';
import { PendingInvoice } from '@/types/models';
import { CenteredModal, ModalHeader } from '@/components/CenteredModal';
import {
  DateField,
  FieldLabel,
  FormError,
  GhostButton,
  ModalButtonRow,
  PrimaryButton,
  SelectField,
  TextField,
} from '@/components/Form';

const VEHICLE_TYPE_PLACEHOLDER = '— Select —';
const VEHICLE_TYPE_OPTIONS = [VEHICLE_TYPE_PLACEHOLDER, 'FTL (Full Truck Load)', 'PTL (Part Truck Load)'];
const TRANSPORTER_PLACEHOLDER = '— Select Transporter —';
/** Appended to the route's transporter list so a depot can dispatch via a carrier SAP
 *  doesn't have on that route. Picking it reveals a free-text box, and whatever is typed
 *  is sent as the SAME `transporter` field — SAP sees a plain name either way. */
const TRANSPORTER_OTHER = 'Others';
const TRANSPORTER_OTHER_MAX = 100;
const VEHICLE_TYPE_SHORT: Record<string, string> = {
  'FTL (Full Truck Load)': 'FTL',
  'PTL (Part Truck Load)': 'PTL',
};

/** Map whatever SAP holds for Vehicle Type (e.g. "FTL", "ptl", "FTL (Full Truck Load)") to a dropdown option. */
function sapVehicleType(raw?: string): string {
  const v = (raw ?? '').trim().toUpperCase();
  if (v.startsWith('FTL')) return 'FTL (Full Truck Load)';
  if (v.startsWith('PTL')) return 'PTL (Part Truck Load)';
  return '';
}

/** Ported 1:1 from the "dispatch" inline form in dis_shared_components.py render_pending() (§ _sh_action == "dispatch"). */
export function DispatchModal({
  visible,
  row,
  onClose,
  onSuccess,
}: {
  visible: boolean;
  row: PendingInvoice;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const { applyLocalStatus } = useData();
  const invDate = toDate(row.invoice_date);

  // LR Number, Vehicle Type and Transporter come from SAP when it already has them: shown
  // read-only (greyed out). When SAP has no value the field stays editable. Dispatch Date,
  // Vehicle No and Cases are always editable.
  const sapLr = (row.lr_no ?? '').trim();
  const sapVType = sapVehicleType(row.vehicle_type);
  const sapTransporter = (row.transporter ?? '').trim();
  const lrLocked = !!sapLr;
  // Route Code / Distance / Town / EDD: shown from SAP when present (read-only). If the route code
  // is missing it is typed in and the lookup button fills Distance, Town and EDD.
  // Route Code, Distance, Town and EDD are one unit: either SAP supplies all of them (all read-only),
  // or none are used — Route Code is then typed in and Fetch fills the other three (always read-only).
  const sapDistance = sfloat(row.distance_km) || null;
  const sapTown = (row.town ?? '').trim();
  const sapEdd = row.edd ?? null;
  const routeFromSap = !!(row.route_code ?? '').trim() && !!sapDistance && !!sapTown && !!toDate(sapEdd);
  const sapRoute = routeFromSap ? (row.route_code ?? '').trim() : '';
  const routeLocked = routeFromSap;
  const vehicleTypeLocked = !!sapVType;
  const transporterLocked = !!sapTransporter;

  const [dispatchDate, setDispatchDate] = useState<Date>(todayDate());
  const [lrNo, setLrNo] = useState('');
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPE_PLACEHOLDER);
  const [vehicleNo, setVehicleNo] = useState('');
  const [transporter, setTransporter] = useState(TRANSPORTER_PLACEHOLDER);
  const [transporterOptions, setTransporterOptions] = useState<string[]>([
    TRANSPORTER_PLACEHOLDER,
    TRANSPORTER_OTHER,
  ]);
  const [otherTransporter, setOtherTransporter] = useState('');
  const [cases, setCases] = useState('0');
  const [routeCode, setRouteCode] = useState('');
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [town, setTown] = useState('');
  const [edd, setEdd] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  /** Shown right under the Route Code field — the form-level error sits at the bottom, off-screen when scrolled. */
  const [routeError, setRouteError] = useState<string | null>(null);
  /** The route the details/transporter list currently belong to — from SAP, or the last successful Fetch. */
  const [confirmedRoute, setConfirmedRoute] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDispatchDate(todayDate());
    setLrNo(sapLr);
    setVehicleType(sapVType || VEHICLE_TYPE_PLACEHOLDER);
    setVehicleNo('');
    setTransporter(sapTransporter || TRANSPORTER_PLACEHOLDER);
    setOtherTransporter('');
    setCases(String(row.no_of_cases ?? 0));
    setRouteCode(sapRoute);
    setConfirmedRoute(sapRoute);
    setDistanceKm(routeFromSap ? sapDistance : null);
    setTown(routeFromSap ? sapTown : '');
    setEdd(routeFromSap ? sapEdd : null);
    setLookingUp(false);
    setRouteError(null);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, row.invoice_no]);

  // Transporters belong to the route, so the list is (re)loaded for the confirmed route only.
  useEffect(() => {
    if (!visible) return;
    // A SAP-supplied transporter is locked, so make sure it is in the list even if the route's list lacks it.
    const withSap = (opts: string[]) =>
      sapTransporter && !opts.includes(sapTransporter) ? [sapTransporter, ...opts] : opts;
    setTransporterOptions(withSap([TRANSPORTER_PLACEHOLDER, TRANSPORTER_OTHER]));
    if (!confirmedRoute) return;
    let cancelled = false;
    getTransporters(confirmedRoute)
      .then((opts) => {
        if (!cancelled) setTransporterOptions(withSap([TRANSPORTER_PLACEHOLDER, ...opts, TRANSPORTER_OTHER]));
      })
      .catch(() => {
        if (!cancelled) setTransporterOptions(withSap([TRANSPORTER_PLACEHOLDER, TRANSPORTER_OTHER]));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, confirmedRoute, row.invoice_no]);

  const isFtl = vehicleType === 'FTL (Full Truck Load)';
  const isOtherTransporter = transporter === TRANSPORTER_OTHER;
  /** The single value that goes to SAP, whichever way it was chosen. */
  const transporterName = (isOtherTransporter ? otherTransporter : transporter).trim();

  async function handleRouteLookup() {
    const rc = routeCode.trim();
    if (!rc) {
      setRouteError('Enter a Route Code first.');
      return;
    }
    setError(null);
    setRouteError(null);
    setLookingUp(true);
    try {
      // Invoice date as a plain Y-M-D (no timezone conversion) — it is the Fkdat key SAP needs.
      const fkdat = String(row.invoice_date ?? '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fkdat)) {
        setRouteError('Invoice date is missing, so route details cannot be fetched.');
        return;
      }
      const d = await getRouteDetails(row.depot, rc, fkdat);
      setDistanceKm(d.distance_km || null);
      setTown(d.town ?? '');
      setEdd(d.edd ?? null);
      setConfirmedRoute(rc);
    } catch (e) {
      setRouteError(e instanceof ApiError ? e.message : 'Could not fetch route details. Please try again.');
    } finally {
      setLookingUp(false);
    }
  }

  async function handleSubmit() {
    const errs: string[] = [];
    if (!dispatchDate) errs.push('Dispatch Date required.');
    // Compare calendar dates (via isoDate's local-timezone Y-M-D), not raw Date timestamps —
    // toDate(row.invoice_date) parses a date-only string as UTC midnight, while dispatchDate is
    // always local midnight, so on the invoice date itself `dispatchDate < invDate` was true in
    // any timezone ahead of UTC (e.g. IST), wrongly rejecting the invoice date itself.
    else if (invDate && isoDate(dispatchDate) < isoDate(invDate))
      errs.push(`Date before Invoice Date (${fd(row.invoice_date)}).`);
    if (!lrNo.trim()) errs.push('LR Number required.');
    if (vehicleType === VEHICLE_TYPE_PLACEHOLDER) errs.push('Vehicle Type required.');
    if (isFtl && !vehicleNo.trim())
      errs.push("Vehicle No is required for FTL — enter the vehicle number or 'NA' if not available.");
    // Route-block problems are reported under the Route Code field, not at the bottom of the form.
    let routeProblem: string | null = null;
    if (!routeCode.trim()) routeProblem = 'Route Code required.';
    else if (!distanceKm || !town.trim() || !edd)
      routeProblem = 'Distance, Town and EDD required — click Fetch to load them for this Route Code.';
    setRouteError(routeProblem);
    if (!transporter || transporter === TRANSPORTER_PLACEHOLDER) errs.push('Transporter required.');
    else if (isOtherTransporter && !transporterName) errs.push('Transporter name required.');
    if (!cases.trim() || !Number.isFinite(Number(cases)) || Number(cases) <= 0)
      errs.push('Cases required (must be greater than 0).');

    if (errs.length || routeProblem) {
      setError(errs.length ? errs.join(' · ') : null);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const casesNum = Number(cases);
      const casesVal = Number((Number.isFinite(casesNum) ? casesNum : 0).toFixed(2));
      await postDispatch({
        invoice_no: row.invoice_no,
        werks: row.depot,
        row_data: row,
        dispatch_date: isoDate(dispatchDate),
        edd,
        lr_no: lrNo.trim(),
        vehicle_no: vehicleNo.trim(),
        vehicle_type: vehicleType,
        transporter: transporterName,
        cases: casesVal,
        route_code: routeCode.trim(),
        distance_km: distanceKm,
        town: town.trim(),
      });
      // Move the row to Dispatched locally so it leaves Pending immediately. SAP's POST
      // returns before the update task commits, so an instant re-read can still miss it;
      // the focus refresh reconciles against SAP the next time a tab is opened.
      applyLocalStatus(row.invoice_no, 'Dispatched', {
        dispatch_date: isoDate(dispatchDate),
        lr_no: lrNo.trim(),
        vehicle_no: vehicleNo.trim(),
        vehicle_type: vehicleType,
        transporter: transporterName,
        route_code: routeCode.trim(),
        town,
        edd,
        ...(distanceKm ? { distance_km: distanceKm } : {}),
        // postDispatch sends Fkimg blank (not 0) when cases is 0, so only patch what SAP got.
        ...(casesVal ? { no_of_cases: casesVal } : {}),
      });
      const vtShort = VEHICLE_TYPE_SHORT[vehicleType] ?? vehicleType;
      onSuccess(`✓ ${row.invoice_no} dispatched via ${transporterName} [${vtShort}]`);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not dispatch invoice. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CenteredModal visible={visible} onClose={onClose}>
      <ModalHeader
        iconBg={colors.greenLt}
        icon="🚚"
        title="Dispatch Invoice"
        titleColor={colors.greenDk}
        subtitle={`Invoice · ${row.invoice_no} · ${fmtCw(row.no_of_cases, row.gross_weight_kg)} · ${fd(row.invoice_date)} · ${row.customer_name}`}
      />

      <FieldLabel text="Dispatch Date" required />
      <DateField
        value={dispatchDate}
        onChange={setDispatchDate}
        minimumDate={invDate ?? undefined}
        maximumDate={todayDate()}
      />

      <FieldLabel text="Route Code" required />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <TextField
            value={routeCode}
            onChangeText={(v) => {
              const next = v.toUpperCase();
              setRouteCode(next);
              setRouteError(null);
              if (next.trim() !== confirmedRoute) {
                // Route changed after a Fetch: the fetched values and transporter no longer apply.
                setConfirmedRoute('');
                setDistanceKm(null);
                setTown('');
                setEdd(null);
                if (!transporterLocked) {
                  setTransporter(TRANSPORTER_PLACEHOLDER);
                  setOtherTransporter('');
                }
              }
            }}
            placeholder="Enter route code"
            disabled={routeLocked}
          />
        </View>
        {!routeLocked ? (
          <Pressable
            onPress={handleRouteLookup}
            disabled={lookingUp}
            accessibilityLabel="Fetch distance, town and EDD for this route code"
            style={{
              height: 34,
              paddingHorizontal: 12,
              borderRadius: 6,
              backgroundColor: colors.green,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: lookingUp ? 0.6 : 1,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{lookingUp ? '…' : 'Fetch'}</Text>
          </Pressable>
        ) : null}
      </View>

      {routeError ? <Text style={{ color: colors.red, fontSize: 11, marginTop: 4 }}>{routeError}</Text> : null}

      <FieldLabel text="Distance" required />
      <TextField value={distanceKm ? `${Math.round(distanceKm)} km` : ''} onChangeText={() => {}} placeholder="—" disabled />

      <FieldLabel text="Town" required />
      <TextField value={town} onChangeText={() => {}} placeholder="—" disabled />

      <FieldLabel text="EDD" required />
      <TextField value={edd ? fd(edd) : ''} onChangeText={() => {}} placeholder="—" disabled />

      <FieldLabel text="LR Number" required />
      <TextField value={lrNo} onChangeText={setLrNo} placeholder="Enter LR number" disabled={lrLocked} />

      <FieldLabel text="Vehicle Type" required />
      <SelectField
        value={vehicleType}
        options={VEHICLE_TYPE_OPTIONS}
        onChange={setVehicleType}
        disabled={vehicleTypeLocked}
      />

      <FieldLabel text="Vehicle No" required={isFtl} />
      <TextField
        value={vehicleNo}
        onChangeText={setVehicleNo}
        placeholder={isFtl ? 'e.g. WB12AB3456 or NA' : 'e.g. WB12AB3456'}
      />

      <FieldLabel text="Transporter" required />
      {!confirmedRoute && !transporterLocked ? (
        <Text style={{ fontSize: 10, color: colors.g500, marginBottom: 4 }}>Fill the Route details first — transporters depend on the route.</Text>
      ) : null}
      <SelectField
        value={transporter}
        options={transporterOptions}
        disabled={transporterLocked || !confirmedRoute}
        onChange={(v) => {
          setTransporter(v);
          if (v !== TRANSPORTER_OTHER) setOtherTransporter('');
        }}
      />

      {isOtherTransporter ? (
        <>
          <FieldLabel text="Transporter Name" required />
          <TextField
            value={otherTransporter}
            // Capped here rather than on the shared TextField so no other form is affected.
            onChangeText={(v) => setOtherTransporter(v.slice(0, TRANSPORTER_OTHER_MAX))}
            placeholder={`Enter transporter name (max ${TRANSPORTER_OTHER_MAX} characters)`}
          />
        </>
      ) : null}

      <FieldLabel text="Cases" required />
      <TextField value={cases} onChangeText={setCases} placeholder="0.00" keyboardType="decimal-pad" />

      <FormError text={error} />

      <ModalButtonRow>
        <GhostButton label="✕ Cancel" onPress={onClose} />
        <PrimaryButton label="🚚 Dispatch" onPress={handleSubmit} color={colors.green} loading={submitting} />
      </ModalButtonRow>
    </CenteredModal>
  );
}
