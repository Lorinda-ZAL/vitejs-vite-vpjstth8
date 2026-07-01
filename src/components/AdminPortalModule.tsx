import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import * as XLSX from 'xlsx';
import {
  Search,
  Download,
  RefreshCw,
  CheckSquare,
  Square,
  Upload,
  Edit3,
  Check,
  X,
  Plus,
} from 'lucide-react';

export default function AdminPortalModule() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter Configuration States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterColumn1, setFilterColumn1] = useState('shipping_line');
  const [filterValue1, setFilterValue1] = useState('ALL');
  const [filterColumn2, setFilterColumn2] = useState('iso_type');
  const [filterValue2, setFilterValue2] = useState('ALL');
  const [filterColumn3, setFilterColumn3] = useState('status');
  const [filterValue3, setFilterValue3] = useState('ALL');

  // Interactive Sorting Configuration States
  const [sortColumn, setSortColumn] = useState<string>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Checkbox Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Inline Cell Grid Editing Row States
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  // 📝 UPDATED: Form defaults modified to support standard tracking metrics
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({
    container_id: '',
    status: 'EXPECTED',
    shipping_line: 'MACS',
    iso_type: '22G1',
    seal_no: '',
    temp_setting: 'DRY',
    temperature_value: '',
    vessel_name: '',
    voyage_number: '',
    booking_ref: '',
    sap_nr: '',
    vgm: '',
    customer: '',
    shipper: '',
    client_ref: '',
    lcl_ref: '',
  });

  // Fetch data records directly from Supabase Cloud
  async function loadAdminData() {
    setLoading(true);
    const { data, error } = await supabase
      .from('container_inventory')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setInventory(data);
      setSelectedIds([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);
  function getUniqueValuesForColumn(columnName: string) {
    const values = inventory
      .map((item) => String(item[columnName] || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort();
  }

  function formatTransactionNr(sequenceId: number | null) {
    if (!sequenceId) return 'ZALCPT000000';
    return `ZALCPT${String(sequenceId).padStart(6, '0')}`;
  }

  function formatWeightToKg(vgmVal: number | null) {
    if (!vgmVal) return '0 kg';
    const kgWeight =
      vgmVal < 1000 ? Math.round(vgmVal * 1000) : Math.round(vgmVal);
    return `${kgWeight.toLocaleString()} kg`;
  }

  function calculateDepotStorageDays(
    inDateStr: string | null,
    outDateStr: string | null
  ) {
    if (!inDateStr) return '—';
    const start = new Date(inDateStr);
    const end = outDateStr ? new Date(outDateStr) : new Date();
    const diffTime = Math.abs(
      end.setHours(0, 0, 0, 0) - start.setHours(0, 0, 0, 0)
    );
    return `${Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1} Days`;
  }

  function triggerHeaderSort(columnKey: string) {
    if (sortColumn === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  }

  function startCellEdit(item: any) {
    setEditingId(item.transaction_nr);
    setEditForm({ ...item });
  }

  // 📝 SUBMIT ENGINE: Save your complete new data entries directly into your server tables
  async function handleAddNewRow(e: React.FormEvent) {
    e.preventDefault();
    if (!addForm.container_id.trim()) return alert('Container ID is required.');

    const { error } = await supabase.from('container_inventory').insert([
      {
        container_nr: addForm.container_id.toUpperCase().trim(),
        status: addForm.status,
        shipping_line: addForm.shipping_line.toUpperCase().trim(),
        iso_type: addForm.iso_type.toUpperCase().trim(),
        container_type: addForm.temp_setting,
        seal_nr_expected: addForm.seal_no.toUpperCase().trim() || null,
        temperature_setting:
          addForm.temp_setting === 'REEFER'
            ? Number(addForm.temperature_value || 0)
            : null,
        vessel_name: addForm.vessel_name.toUpperCase().trim() || null,
        voyage_number: addForm.voyage_number.toUpperCase().trim() || null,
        booking_ref: addForm.booking_ref.toUpperCase().trim() || null,
        sap_nr: addForm.sap_nr.toUpperCase().trim() || null,
        vgm: addForm.vgm ? Number(addForm.vgm) : 0,
        customer: addForm.customer.trim() || null,
        shipper: addForm.shipper.trim() || null,
        client_ref: addForm.client_ref.trim() || null,
        lcl_ref: addForm.lcl_ref.trim() || null,
      },
    ]);

    if (error) {
      alert('Failed to insert complete row parameters: ' + error.message);
    } else {
      setShowAddForm(false);
      setAddForm({
        container_id: '',
        status: 'EXPECTED',
        shipping_line: 'MACS',
        iso_type: '22G1',
        seal_no: '',
        temp_setting: 'DRY',
        temperature_value: '',
        vessel_name: '',
        voyage_number: '',
        booking_ref: '',
        sap_nr: '',
        vgm: '',
        customer: '',
        shipper: '',
        client_ref: '',
        lcl_ref: '',
      });
      loadAdminData();
    }
  }
  async function saveCellEdit() {
    const { error } = await supabase
      .from('container_inventory')
      .update({
        status: editForm.status,
        container_nr: editForm.container_nr.toUpperCase().trim(),
        seal_nr_expected: editForm.seal_nr_expected.toUpperCase().trim(),
        temperature_setting: editForm.temperature_setting
          ? Number(editForm.temperature_setting)
          : null,
        vessel_name: editForm.vessel_name.toUpperCase().trim(),
        voyage_number: editForm.voyage_number.toUpperCase().trim(),
        booking_ref: editForm.booking_ref.toUpperCase().trim(),
        shipping_line: editForm.shipping_line.toUpperCase().trim(),
        sap_nr: editForm.sap_nr ? editForm.sap_nr.toUpperCase().trim() : null,
        vgm: editForm.vgm ? Number(editForm.vgm) : 0,
        iso_type: editForm.iso_type.toUpperCase().trim(),
        customer: editForm.customer ? editForm.customer.trim() : null,
        shipper: editForm.shipper ? editForm.shipper.trim() : null,
        client_ref: editForm.client_ref ? editForm.client_ref.trim() : null,
        lcl_ref: editForm.lcl_ref ? editForm.lcl_ref.trim() : null,
      })
      .eq('transaction_nr', editingId);

    if (error) {
      alert('Row update adjustment blocked: ' + error.message);
    } else {
      setEditingId(null);
      loadAdminData();
    }
  }

  function handleTemplateManifestUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames];
        const rawRows: any[] = XLSX.utils.sheet_to_json(ws);

        if (rawRows.length === 0)
          return alert('Spreadsheet contains no readable rows.');

        const upsertPayload = rawRows
          .map((row) => {
            const rawVgm = Number(row.VGM || row.vgm || 0);
            return {
              container_nr: String(row.Container_ID || row.container_nr || '')
                .toUpperCase()
                .trim(),
              status: String(row.Status || row.status || 'EXPECTED')
                .toUpperCase()
                .trim(),
              shipping_line: String(
                row.Shipping_Line || row.shipping_line || 'MACS'
              )
                .toUpperCase()
                .trim(),
              iso_type: String(row.ISO_Type || row.iso_type || '22G1')
                .toUpperCase()
                .trim(),
              size: Number(
                row.size ||
                  (String(row.iso_type || '').startsWith('2') ? 20 : 40)
              ),
              container_type: String(row.iso_type || '').includes('R')
                ? 'REEFER'
                : 'DRY',
              seal_nr_expected: String(row.Seal_ID || row.seal_nr || 'PENDING')
                .toUpperCase()
                .trim(),
              vessel_name: String(row.Vessel || row.vessel_name || 'MANIFEST')
                .toUpperCase()
                .trim(),
              voyage_number: String(row.Voyage || row.voyage_number || 'LOCAL')
                .toUpperCase()
                .trim(),
              pod: String(row.POD || row.pod || 'ZACPL')
                .toUpperCase()
                .trim(),
              booking_ref: String(
                row.Booking_Ref || row.booking_ref || 'MANUAL'
              )
                .toUpperCase()
                .trim(),
              sap_nr:
                row.SAP_Nr || row.sap_nr
                  ? String(row.SAP_Nr || row.sap_nr)
                      .toUpperCase()
                      .trim()
                  : null,
              vgm: rawVgm,
              customer:
                row.Customer || row.customer
                  ? String(row.Customer || row.customer).trim()
                  : null,
              shipper:
                row.Shipper || row.shipper
                  ? String(row.Shipper || row.shipper).trim()
                  : null,
              client_ref:
                row.Client_Ref || row.client_ref
                  ? String(row.Client_Ref || row.client_ref).trim()
                  : null,
              lcl_ref:
                row.LCL_Ref || row.lcl_ref
                  ? String(row.LCL_Ref || row.lcl_ref).trim()
                  : null,
            };
          })
          .filter((item) => item.container_nr.length > 4);

        const { error } = await supabase
          .from('container_inventory')
          .upsert(upsertPayload, { onConflict: 'container_nr' });

        if (error) throw error;
        alert(
          `Bulk Manifest UPSERT Complete! Loaded ${upsertPayload.length} rows.`
        );
        loadAdminData();
      } catch (err: any) {
        alert('Data layout match failure: ' + err.message);
      }
    };
    reader.readAsBinaryString(file);
  }

  function downloadBlankTemplateFile() {
    const templateHeaders = [
      {
        Container_ID: 'ZALU1234567',
        Status: 'EXPECTED',
        Shipping_Line: 'MACS',
        ISO_Type: '22G1',
        Seal_ID: 'SEAL-9941',
        Vessel: 'MACS MERKUR',
        Voyage: '241A',
        POD: 'ZACPL',
        Booking_Ref: 'BKG-99211',
        SAP_Nr: '',
        VGM: '21000',
        Customer: '',
        Shipper: '',
        Client_Ref: '',
        LCL_Ref: '',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateHeaders);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
    XLSX.writeFile(workbook, 'ZAL_Bulk_PreAdvice_Template.xlsx');
  }

  function downloadTargetedExcel() {
    const rowsToExport = inventory.filter((item) =>
      selectedIds.includes(item.transaction_nr)
    );
    if (rowsToExport.length === 0) return alert('Please select rows first.');
    const dataForExcel = rowsToExport.map((item) => ({
      Transaction_ID: formatTransactionNr(item.sequence_id),
      Status: item.status,
      Container_ID: item.container_nr,
      Seal_ID: item.seal_nr_verified || item.seal_nr_expected || '',
      Temp_Setting:
        item.container_type === 'REEFER'
          ? `${item.temperature_setting} °C`
          : 'DRY',
      Vessel: item.vessel_name || '',
      Voyage: item.voyage_number || '',
      POD: item.pod || '',
      Booking_Ref: item.booking_ref || '',
      Shipping_Line: item.shipping_line || '',
      SAP_Nr: item.sap_nr || '',
      VGM: formatWeightToKg(item.vgm),
      ISO_Type: item.iso_type || '',
      Customer: item.customer || '',
      Shipper: item.shipper || '',
      Client_Ref: item.client_ref || '',
      LCL_Ref: item.lcl_ref || '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
    XLSX.writeFile(workbook, `ZAL_Ledger_Extract.xlsx`);
  }
  useEffect(() => {
    let result = inventory;

    if (searchQuery) {
      const query = searchQuery.toUpperCase().trim();
      result = result.filter(
        (item) =>
          (item.container_nr &&
            item.container_nr.toUpperCase().includes(query)) ||
          (item.vessel_name &&
            item.vessel_name.toUpperCase().includes(query)) ||
          (item.booking_ref && item.booking_ref.toUpperCase().includes(query))
      );
    }

    if (filterColumn1 && filterValue1 !== 'ALL')
      result = result.filter(
        (item) => String(item[filterColumn1] || '').trim() === filterValue1
      );
    if (filterColumn2 && filterValue2 !== 'ALL')
      result = result.filter(
        (item) => String(item[filterColumn2] || '').trim() === filterValue2
      );
    if (filterColumn3 && filterValue3 !== 'ALL')
      result = result.filter(
        (item) => String(item[filterColumn3] || '').trim() === filterValue3
      );

    result = [...result].sort((a, b) => {
      let valA = a[sortColumn];
      let valB = b[sortColumn];
      if (typeof valA === 'string')
        return sortDirection === 'asc'
          ? valA.localeCompare(String(valB))
          : String(valB).localeCompare(valA);
      return sortDirection === 'asc'
        ? (valA || 0) - (valB || 0)
        : (valB || 0) - (valA || 0);
    });

    setFilteredData(result);
  }, [
    searchQuery,
    filterColumn1,
    filterValue1,
    filterColumn2,
    filterValue2,
    filterColumn3,
    filterValue3,
    sortColumn,
    sortDirection,
    inventory,
  ]);

  function toggleRowSelection(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllVisible() {
    const visibleIds = filteredData.map((item) => item.transaction_nr);
    if (visibleIds.every((id) => selectedIds.includes(id))) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  return (
    <div className="w-full space-y-4 text-[#414042]">
      {showAddForm && (
        <form
          onSubmit={handleAddNewRow}
          className="bg-neutral-800 p-5 rounded-lg shadow-xl border-l-8 border-amber-500 text-white space-y-4 text-xs font-semibold"
        >
          <div className="flex items-center justify-between border-b border-neutral-700 pb-2">
            <h3 className="font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Full Ledger Row Parameters
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 🛠️ Form Row 1: Includes your explicit tracking workflow statuses */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Container ID *
              </label>
              <input
                type="text"
                placeholder="ZALU1234567"
                value={addForm.container_id}
                onChange={(e) =>
                  setAddForm({ ...addForm, container_id: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Status
              </label>
              <select
                value={addForm.status}
                onChange={(e) =>
                  setAddForm({ ...addForm, status: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              >
                <option value="EXPECTED">EXPECTED</option>
                <option value="IN_YARD">IN_YARD</option>
                <option value="GATED_OUT">GATED_OUT</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Shipping Line
              </label>
              <input
                type="text"
                value={addForm.shipping_line}
                onChange={(e) =>
                  setAddForm({ ...addForm, shipping_line: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                ISO Type
              </label>
              <input
                type="text"
                value={addForm.iso_type}
                onChange={(e) =>
                  setAddForm({ ...addForm, iso_type: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Seal Number
              </label>
              <input
                type="text"
                placeholder="SEAL-123"
                value={addForm.seal_no}
                onChange={(e) =>
                  setAddForm({ ...addForm, seal_no: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
          {/* Form Row 2 */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Cargo Layout Type
              </label>
              <select
                value={addForm.temp_setting}
                onChange={(e) =>
                  setAddForm({ ...addForm, temp_setting: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              >
                <option value="DRY">DRY CARGO</option>
                <option value="REEFER">REEFER CONTAINER</option>
              </select>
            </div>
            {addForm.temp_setting === 'REEFER' && (
              <div>
                <label className="block text-[10px] text-amber-400 uppercase mb-1">
                  Temp Value (°C)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="-18"
                  value={addForm.temperature_value}
                  onChange={(e) =>
                    setAddForm({
                      ...addForm,
                      temperature_value: e.target.value,
                    })
                  }
                  className="w-full bg-neutral-900 border border-amber-500 rounded p-2 text-white focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Vessel Name
              </label>
              <input
                type="text"
                placeholder="MACS MERKUR"
                value={addForm.vessel_name}
                onChange={(e) =>
                  setAddForm({ ...addForm, vessel_name: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Voyage
              </label>
              <input
                type="text"
                placeholder="241A"
                value={addForm.voyage_number}
                onChange={(e) =>
                  setAddForm({ ...addForm, voyage_number: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Booking Ref
              </label>
              <input
                type="text"
                placeholder="BKG-99"
                value={addForm.booking_ref}
                onChange={(e) =>
                  setAddForm({ ...addForm, booking_ref: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Form Row 3 */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                SAP Nr (Belcon)
              </label>
              <input
                type="text"
                value={addForm.sap_nr}
                onChange={(e) =>
                  setAddForm({ ...addForm, sap_nr: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white uppercase focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                VGM Weight (kg)
              </label>
              <input
                type="number"
                placeholder="24000"
                value={addForm.vgm}
                onChange={(e) =>
                  setAddForm({ ...addForm, vgm: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Customer
              </label>
              <input
                type="text"
                value={addForm.customer}
                onChange={(e) =>
                  setAddForm({ ...addForm, customer: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Shipper
              </label>
              <input
                type="text"
                value={addForm.shipper}
                onChange={(e) =>
                  setAddForm({ ...addForm, shipper: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                Client Ref
              </label>
              <input
                type="text"
                value={addForm.client_ref}
                onChange={(e) =>
                  setAddForm({ ...addForm, client_ref: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-400 uppercase mb-1">
                LCL Ref
              </label>
              <input
                type="text"
                value={addForm.lcl_ref}
                onChange={(e) =>
                  setAddForm({ ...addForm, lcl_ref: e.target.value })
                }
                className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-neutral-700">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-neutral-700 hover:bg-neutral-600 font-bold px-4 py-2 rounded uppercase tracking-wider text-[10px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-black px-6 py-2 rounded uppercase tracking-wider text-[10px] shadow-md"
            >
              Commit Full Row Entry
            </button>
          </div>
        </form>
      )}

      <div className="bg-white p-5 rounded-lg shadow-md border-t-8 border-[#E31E24] space-y-4 text-xs font-semibold">
        <div className="relative w-full">
          <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by Container Number, Vessel Name, or Booking Reference..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-neutral-50 border-2 border-neutral-200 rounded p-2.5 pl-10 text-neutral-900 uppercase font-bold focus:outline-none focus:border-neutral-500 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2 bg-neutral-50 p-2 rounded border border-neutral-200">
            <select
              value={filterColumn1}
              onChange={(e) => {
                setFilterColumn1(e.target.value);
                setFilterValue1('ALL');
              }}
              className="bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-800 text-xs focus:outline-none"
            >
              <option value="shipping_line">Shipping Line</option>
              <option value="status">Yard Status</option>
              <option value="iso_type">ISO Type</option>
            </select>
            <select
              value={filterValue1}
              onChange={(e) => setFilterValue1(e.target.value)}
              className="flex-1 bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-900 text-xs focus:outline-none"
            >
              {inventory.length > 0 && (
                <option value="ALL">Show All Values</option>
              )}
              {getUniqueValuesForColumn(filterColumn1).map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 bg-neutral-50 p-2 rounded border border-neutral-200">
            <select
              value={filterColumn2}
              onChange={(e) => {
                setFilterColumn2(e.target.value);
                setFilterValue2('ALL');
              }}
              className="bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-800 text-xs focus:outline-none"
            >
              <option value="iso_type">ISO Type</option>
              <option value="shipping_line">Shipping Line</option>
              <option value="status">Yard Status</option>
            </select>
            <select
              value={filterValue2}
              onChange={(e) => setFilterValue2(e.target.value)}
              className="flex-1 bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-900 text-xs focus:outline-none"
            >
              {inventory.length > 0 && (
                <option value="ALL">Show All Values</option>
              )}
              {getUniqueValuesForColumn(filterColumn2).map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 bg-neutral-50 p-2 rounded border border-neutral-200">
            <select
              value={filterColumn3}
              onChange={(e) => {
                setFilterColumn3(e.target.value);
                setFilterValue3('ALL');
              }}
              className="bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-800 text-xs focus:outline-none"
            >
              <option value="status">Yard Status</option>
              <option value="shipping_line">Shipping Line</option>
              <option value="iso_type">ISO Type</option>
            </select>
            <select
              value={filterValue3}
              onChange={(e) => setFilterValue3(e.target.value)}
              className="flex-1 bg-white border border-neutral-300 rounded p-1.5 font-bold text-neutral-900 text-xs focus:outline-none"
            >
              {inventory.length > 0 && (
                <option value="ALL">Show All Values</option>
              )}
              {getUniqueValuesForColumn(filterColumn3).map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-neutral-100 pt-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={downloadBlankTemplateFile}
              className="bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-2 px-3 rounded uppercase tracking-wider text-[10px] flex items-center gap-1 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Download Blank Template
            </button>
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-neutral-950 font-black py-2 px-4 rounded uppercase tracking-wider text-[10px] flex items-center justify-center gap-1.5 shadow transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Line Entry
            </button>
            <label className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-2 px-3 rounded uppercase tracking-wider text-[10px] flex items-center gap-1 cursor-pointer shadow-sm">
              <Upload className="w-3.5 h-3.5" /> Upload Pre-Advice Sheet
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={handleTemplateManifestUpload}
                className="hidden"
              />
            </label>
          </div>
          <button
            onClick={downloadTargetedExcel}
            disabled={selectedIds.length === 0}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-black py-2.5 px-5 rounded uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 shadow transition-colors"
          >
            <Download className="w-4 h-4" /> Download Selected Manifest Batch (
            {selectedIds.length})
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg p-5 shadow-md border-b-4 border-neutral-300">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[11px] text-neutral-400 font-mono uppercase tracking-wide">
            Viewing {filteredData.length} records • Click header to sort • Click
            pencil icon to edit individual data cells directly
          </p>
          <button
            onClick={loadAdminData}
            className="text-neutral-400 hover:text-neutral-800 transition-colors p-1"
            title="Sync Server Logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto text-[11px] rounded border border-neutral-200">
          <table className="w-full text-left border-collapse min-w-[1900px]">
            <thead>
              <tr className="bg-neutral-50 text-neutral-500 font-bold border-b border-neutral-200 uppercase tracking-wider text-[8px] select-none">
                <th
                  className="p-3.5 w-12 text-center cursor-pointer"
                  onClick={toggleSelectAllVisible}
                >
                  <div className="inline-block text-neutral-500">
                    {filteredData.length > 0 &&
                    filteredData.every((item) =>
                      selectedIds.includes(item.transaction_nr)
                    ) ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 fill-emerald-50" />
                    ) : (
                      <Square className="w-4 h-4 text-neutral-400" />
                    )}
                  </div>
                </th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('sequence_id')}
                >
                  Transaction ID{' '}
                  {sortColumn === 'sequence_id' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('status')}
                >
                  Status{' '}
                  {sortColumn === 'status' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th className="p-3.5 font-black text-red-700 bg-red-50/20">
                  Storage Days
                </th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('container_nr')}
                >
                  Container ID{' '}
                  {sortColumn === 'container_nr' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th className="p-3.5">Seal ID</th>
                <th className="p-3.5">Temp Setting</th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('vessel_name')}
                >
                  Vessel{' '}
                  {sortColumn === 'vessel_name' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th className="p-3.5">Voyage</th>
                <th className="p-3.5">POD</th>
                <th className="p-3.5">Booking Ref</th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('shipping_line')}
                >
                  Shipping Line{' '}
                  {sortColumn === 'shipping_line' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th className="p-3.5 text-amber-700">SAP Nr (Belcon)</th>
                <th className="p-3.5 text-emerald-700">VGM</th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('iso_type')}
                >
                  ISO Type{' '}
                  {sortColumn === 'iso_type' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th
                  className="p-3.5 cursor-pointer hover:bg-neutral-100"
                  onClick={() => triggerHeaderSort('customer')}
                >
                  Customer{' '}
                  {sortColumn === 'customer' &&
                    (sortDirection === 'asc' ? '▲' : '▼')}
                </th>
                <th className="p-3.5">Shipper</th>
                <th className="p-3.5">Client Ref</th>
                <th className="p-3.5">LCL Ref</th>
                <th className="p-3.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-neutral-700 font-semibold whitespace-nowrap">
              {filteredData.map((item) => {
                const isChecked = selectedIds.includes(item.transaction_nr);
                const isEditing = editingId === item.transaction_nr;
                return (
                  <tr
                    key={item.transaction_nr}
                    className={`hover:bg-neutral-50/40 transition-colors ${
                      isChecked ? 'bg-emerald-50/10' : ''
                    } ${isEditing ? 'bg-amber-50/30' : ''}`}
                  >
                    <td
                      className="p-3 text-center cursor-pointer"
                      onClick={() => toggleRowSelection(item.transaction_nr)}
                    >
                      <div className="inline-block">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 fill-emerald-50" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-300" />
                        )}
                      </div>
                    </td>
                    <td className="p-3 font-mono font-bold text-neutral-900">
                      {formatTransactionNr(item.sequence_id)}
                    </td>
                    <td className="p-3">
                      {isEditing ? (
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded font-bold text-xs focus:border-[#E31E24] text-neutral-900"
                        >
                          <option value="EXPECTED">EXPECTED</option>
                          <option value="IN_YARD">IN_YARD</option>
                          <option value="GATED_OUT">GATED_OUT</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            item.status === 'IN_YARD'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono font-black text-center text-red-700">
                      {calculateDepotStorageDays(
                        item.gate_in_at,
                        item.gate_out_at
                      )}
                    </td>
                    <td className="p-3 font-mono font-bold text-neutral-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.container_nr}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              container_nr: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded font-mono uppercase w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.container_nr
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.seal_nr_expected}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              seal_nr_expected: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded font-mono uppercase w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.seal_nr_verified || item.seal_nr_expected || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-blue-600">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editForm.temperature_setting || ''}
                          placeholder="Dry"
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              temperature_setting: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded font-mono w-16 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : item.container_type === 'REEFER' &&
                        item.temperature_setting !== null ? (
                        `${item.temperature_setting} °C`
                      ) : (
                        'DRY'
                      )}
                    </td>
                    <td className="p-3 text-neutral-800 uppercase">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.vessel_name}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              vessel_name: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-32 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.vessel_name || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.voyage_number}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              voyage_number: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-16 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.voyage_number || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-500">
                      {item.pod || '—'}
                    </td>
                    <td className="p-3 font-mono text-neutral-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.booking_ref}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              booking_ref: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.booking_ref || '—'
                      )}
                    </td>
                    <td className="p-3 font-bold text-neutral-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.shipping_line}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              shipping_line: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-20 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.shipping_line || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-amber-700 font-bold bg-amber-50/20">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.sap_nr || ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, sap_nr: e.target.value })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.sap_nr || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-900 font-bold">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editForm.vgm || ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, vgm: e.target.value })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded w-20 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        formatWeightToKg(item.vgm)
                      )}
                    </td>
                    <td className="p-3 text-neutral-500 font-bold">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.iso_type}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              iso_type: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded uppercase w-16 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.iso_type || '—'
                      )}
                    </td>
                    <td className="p-3 text-neutral-600 font-medium">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.customer || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              customer: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded w-36 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.customer || '—'
                      )}
                    </td>
                    <td className="p-3 text-neutral-600 font-medium">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.shipper || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              shipper: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded w-36 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.shipper || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-500">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.client_ref || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              client_ref: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.client_ref || '—'
                      )}
                    </td>
                    <td className="p-3 font-mono text-neutral-500">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.lcl_ref || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              lcl_ref: e.target.value,
                            })
                          }
                          className="bg-white border border-neutral-300 p-1 rounded w-28 text-neutral-900 focus:border-[#E31E24]"
                        />
                      ) : (
                        item.lcl_ref || '—'
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={saveCellEdit}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            title="Save Row"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1 text-neutral-400 hover:bg-neutral-100 rounded"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startCellEdit(item)}
                          className="p-1 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded"
                          title="Edit Cell Matrix"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredData.length === 0 && (
                <tr>
                  <td
                    colSpan={20}
                    className="text-center p-10 text-neutral-400 font-medium uppercase tracking-wide"
                  >
                    No inventory parameters match filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
