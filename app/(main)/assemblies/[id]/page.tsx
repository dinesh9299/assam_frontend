"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageLayout } from "@/components/layout/page-layout";
import { ModernCard } from "@/components/ui/modern-card";
import { Spin, Table, Tag, message, Descriptions, Badge } from "antd";
import {
  MapPin,
  Users,
  FileText,
  Clock,
  Building,
  Truck,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

export default function AssemblyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const suppliedId = (params as any).documentId ?? (params as any).id;

  const [loading, setLoading] = useState(true);
  const [assembly, setAssembly] = useState<any | null>(null);

  useEffect(() => {
    fetchAssembly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suppliedId]);

  const normalizeItem = (item: any) => {
    const attrs = item?.attributes ?? item;

    const assemblyName =
      item?.Assembly_Name ?? attrs?.Assembly_Name ?? attrs?.assemblyName ?? "";
    const assemblyNo =
      item?.Assembly_No ?? attrs?.Assembly_No ?? attrs?.assemblyNo ?? "";
    const state = item?.State ?? attrs?.State ?? "Bihar";
    const electionDistrict =
      item?.Election_District ?? attrs?.Election_District ?? null;

    const district =
      item?.district?.district_name ??
      attrs?.district?.district_name ??
      attrs?.district?.data?.attributes?.district_name ??
      attrs?.district?.data?.district_name ??
      "";

    const phase =
      item?.district?.Phase ??
      attrs?.district?.Phase ??
      attrs?.district?.data?.attributes?.Phase ??
      attrs?.district?.data?.Phase ??
      "Not specified";

    // locations can be an array or a Strapi relation (data array)
    const rawLocations =
      item?.locations ?? attrs?.locations ?? attrs?.locations?.data ?? [];

    const locations = Array.isArray(rawLocations)
      ? rawLocations.map((loc: any) => {
          const locAttrs = loc?.attributes ?? loc;
          return {
            id: loc?.id ?? locAttrs?.id,
            documentId: loc?.documentId ?? locAttrs?.documentId,
            PS_No: loc?.PS_No ?? locAttrs?.PS_No ?? "",
            PS_Name: loc?.PS_Name ?? locAttrs?.PS_Name ?? "",
            PS_Location: loc?.PS_Location ?? locAttrs?.PS_Location ?? "",
            Installation_Status:
              loc?.Installation_Status ?? locAttrs?.Installation_Status ?? null,
            Survey_Status:
              loc?.Survey_Status ?? locAttrs?.Survey_Status ?? null,
            Latitude: loc?.Latitude ?? locAttrs?.Latitude ?? null,
            Longitude: loc?.Longitude ?? locAttrs?.Longitude ?? null,
            createdAt: loc?.createdAt ?? locAttrs?.createdAt ?? null,
            updatedAt: loc?.updatedAt ?? locAttrs?.updatedAt ?? null,
          };
        })
      : [];

    // Normalize relation arrays (blocks / dispatches) which can be returned in different shapes
    const normalizeRelation = (input: any) => {
      if (!input) return [];
      // If it's an object with data array (Strapi relation)
      if (input.data && Array.isArray(input.data)) {
        return input.data.map((x: any) => ({
          id: x.id ?? x?.attributes?.id,
          documentId: x.documentId ?? x?.attributes?.documentId,
          ...x.attributes,
        }));
      }

      // If it's already an array
      if (Array.isArray(input)) {
        return input.map((x: any) => ({
          id: x.id ?? x?.attributes?.id,
          documentId: x.documentId ?? x?.attributes?.documentId,
          ...x.attributes,
          ...x,
        }));
      }

      // If it's nested under attrs.blocks (object container)
      if (input?.blocks && Array.isArray(input.blocks)) {
        return input.blocks.map((x: any) => ({
          id: x.id ?? x?.attributes?.id,
          documentId: x.documentId ?? x?.attributes?.documentId,
          ...x.attributes,
          ...x,
        }));
      }

      return [];
    };

    const blocks = normalizeRelation(
      item?.blocks ?? attrs?.blocks ?? attrs?.blocks?.data ?? attrs,
    );
    const dispatches = normalizeRelation(
      item?.dispatches ?? attrs?.dispatches ?? attrs?.dispatches?.data ?? attrs,
    );

    const coordinator =
      item?.assembly_coordinator ??
      attrs?.assembly_coordinator ??
      attrs?.assembly_coordinator?.data ??
      null;

    return {
      id: item?.id ?? attrs?.id,
      documentId: item?.documentId ?? attrs?.documentId ?? attrs?.document_id,
      assemblyName,
      assemblyNo,
      state,
      electionDistrict,
      district,
      phase,
      locations,
      blocks,
      dispatches,
      coordinator,
      createdAt: item?.createdAt ?? attrs?.createdAt ?? attrs?.created_at,
      updatedAt: item?.updatedAt ?? attrs?.updatedAt ?? attrs?.updated_at,
      publishedAt:
        item?.publishedAt ?? attrs?.publishedAt ?? attrs?.published_at,
      raw: item,
    };
  };

  const fetchAssembly = async () => {
    if (!suppliedId) return;
    setLoading(true);
    try {
      let res;
      const docId = suppliedId;

      // First try to fetch by documentId (preferred)
      //   res = await api.get(
      //     `/assemblies?populate=*&filters[documentId][$eq]=${encodeURIComponent(
      //       docId,
      //     )}&pagination[page]=1&pagination[pageSize]=1`,
      //   );

      res = await api.get(
        `/assemblies?populate[locations]=true&populate[district]=true&populate[blocks]=true&populate[dispatches]=true&populate[assembly_coordinator][populate]=profile&filters[documentId][$eq]=${encodeURIComponent(docId)}&pagination[page]=1&pagination[pageSize]=1`,
      );

      let items = res.data?.data;

      // If API returned a single object instead of an array, wrap it
      if (items && !Array.isArray(items)) {
        items = [items];
      }

      console.log("Assembly fetch by documentId response:", res.data);

      if (items && items.length > 0) {
        let item = items[0];

        // If relations like blocks/dispatches are missing or empty, try deep-populating by numeric id
        const needsDeepPopulate =
          !item.blocks ||
          (Array.isArray(item.blocks) && item.blocks.length === 0) ||
          !item.dispatches ||
          (Array.isArray(item.dispatches) && item.dispatches.length === 0);

        if (needsDeepPopulate && (item.id || docId)) {
          try {
            let detailRes;
            // Prefer fetching by documentId path with populate=* (works with your example response)
            if (docId && typeof docId === "string" && !/^\d+$/.test(docId)) {
              detailRes = await api.get(
                `/assemblies/${encodeURIComponent(docId)}?populate=*`,
              );
            } else {
              // Fall back to numeric id detail fetch with populate
              detailRes = await api.get(`/assemblies/${item.id}?populate=*`);
            }

            const detailItem = detailRes.data?.data ?? detailRes.data;
            const normalized = normalizeItem(detailItem);
            setAssembly(normalized);
            return;
          } catch (e) {
            console.warn(
              "Deep populate fallback failed, using original item",
              e,
            );
            const normalized = normalizeItem(item);
            setAssembly(normalized);
            return;
          }
        }

        let normalized = normalizeItem(item);

        // If blocks are missing, fetch them directly from /blocks
        if (!(normalized.blocks && normalized.blocks.length > 0) && docId) {
          try {
            const blocksRes = await api.get(
              `/blocks?filters[Assembly][documentId][$eq]=${encodeURIComponent(
                docId,
              )}&populate=*`,
            );
            const blocksRaw = blocksRes.data?.data || [];
            normalized.blocks = blocksRaw.map((b: any) => ({
              id: b.id ?? b?.attributes?.id,
              documentId: b.documentId ?? b?.attributes?.documentId,
              ...b.attributes,
              ...b,
            }));
          } catch (e) {
            console.warn("Failed to fetch blocks fallback:", e);
          }
        }

        // If dispatches are missing, fetch both to/from dispatches and combine
        if (
          !(normalized.dispatches && normalized.dispatches.length > 0) &&
          docId
        ) {
          try {
            const [toRes, fromRes] = await Promise.all([
              api.get(
                `/dispatches?filters[to_assembly][documentId][$eq]=${encodeURIComponent(
                  docId,
                )}&populate=*`,
              ),
              api.get(
                `/dispatches?filters[from_assembly][documentId][$eq]=${encodeURIComponent(
                  docId,
                )}&populate=*`,
              ),
            ]);

            const combined = [
              ...(toRes.data?.data || []),
              ...(fromRes.data?.data || []),
            ];
            const map = new Map();
            combined.forEach((d: any) => {
              const key = d.id ?? d.documentId ?? JSON.stringify(d);
              if (!map.has(key)) map.set(key, d);
            });
            const ds = Array.from(map.values()).map((d: any) => ({
              id: d.id ?? d?.attributes?.id,
              documentId: d.documentId ?? d?.attributes?.documentId,
              ...d.attributes,
              ...d,
            }));

            normalized.dispatches = ds;
          } catch (e) {
            console.warn("Failed to fetch dispatches fallback:", e);
          }
        }

        setAssembly(normalized);
        return;
      }

      // Fallback: if the suppliedId is numeric, try numeric id fetch
      if (/^\d+$/.test(docId)) {
        res = await api.get(`/assemblies/${docId}?populate=*`);
        const raw = res.data?.data ?? res.data;
        if (!raw) {
          message.error("Assembly not found");
          router.back();
          return;
        }
        const normalized = normalizeItem(raw);
        setAssembly(normalized);
        return;
      }

      // If we reach here, nothing found
      message.error("Assembly not found");
      router.back();
    } catch (err) {
      console.error("Failed to fetch assembly:", err);
      message.error("Failed to load assembly details.");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  if (loading || !assembly) {
    return (
      <div className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-5xl mx-auto">
          <Spin size="large" />
        </div>
      </div>
    );
  }

  // Location columns
  const locationColumns = [
    { title: "PS No", dataIndex: "PS_No", key: "PS_No", width: 100 },
    { title: "PS Name", dataIndex: "PS_Name", key: "PS_Name" },
    { title: "PS Location", dataIndex: "PS_Location", key: "PS_Location" },
    {
      title: "Survey Status",
      dataIndex: "Survey_Status",
      key: "Survey_Status",
      width: 140,
      render: (status: string) => (
        <Badge
          color={status === "Completed" ? "green" : "orange"}
          text={status || "Pending"}
        />
      ),
    },
    {
      title: "Installation Status",
      dataIndex: "Installation_Status",
      key: "Installation_Status",
      width: 140,
      render: (status: string) => (
        <Badge
          color={status === "Installed" ? "green" : "orange"}
          text={status || "Pending"}
        />
      ),
    },
    { title: "Lat", dataIndex: "Latitude", key: "Latitude", width: 120 },
    { title: "Lng", dataIndex: "Longitude", key: "Longitude", width: 120 },
    {
      title: "Actions",
      key: "actions",
      width: 120,
      render: (_: any, record: any) => (
        <Button
          onClick={() => router.push(`/locations/${record.documentId}`)}
          size="sm"
          className="bg-blue-500 hover:bg-blue-600 text-white"
        >
          View
        </Button>
      ),
    },
  ];

  // Block columns
  const blockColumns = [
    { title: "Block Name", dataIndex: "Block_Name", key: "Block_Name" },
    { title: "Document ID", dataIndex: "documentId", key: "documentId" },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: any) => (
        <Button
          onClick={() => router.push(`/blocks/${record.documentId}`)}
          size="sm"
          className="bg-green-500 hover:bg-green-600 text-white"
        >
          View Details
        </Button>
      ),
    },
  ];

  // Dispatch columns
  const dispatchColumns = [
    { title: "Material", dataIndex: "Material_Name", key: "Material_Name" },
    { title: "Quantity", dataIndex: "Quantity", key: "Quantity" },
    { title: "From Level", dataIndex: "From_Level", key: "From_Level" },
    { title: "To Level", dataIndex: "To_Level", key: "To_Level" },
    {
      title: "Dispatched By",
      dataIndex: "Dispatched_By",
      key: "Dispatched_By",
    },
    { title: "Received By", dataIndex: "Received_By", key: "Received_By" },
    {
      title: "Status",
      dataIndex: "State",
      key: "State",
      render: (state: string) => (
        <Tag color={state === "Delivered" ? "green" : "orange"}>{state}</Tag>
      ),
    },
    {
      title: "Dispatched On",
      dataIndex: "Dispatched_On",
      key: "Dispatched_On",
    },
    { title: "Received On", dataIndex: "Received_On", key: "Received_On" },
    { title: "Remarks", dataIndex: "Remarks", key: "Remarks" },
  ];

  return (
    <PageLayout>
      <main className="sm:p-8 bg-gray-50 min-h-screen">
        <div className="max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {assembly.assemblyName}
                <span className="text-xl text-gray-500 ml-3">
                  (Assembly #{assembly.assemblyNo})
                </span>
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Tag color="blue" icon={<MapPin className="w-4 h-4" />}>
                  {assembly.district}
                </Tag>
                <Tag color="purple" icon={<Building className="w-4 h-4" />}>
                  {assembly.state}
                </Tag>
                <Tag color="geekblue" icon={<Clock className="w-4 h-4" />}>
                  {assembly.phase}
                </Tag>
                {assembly.coordinator && (
                  <Tag color="green" icon={<User className="w-4 h-4" />}>
                    {assembly.coordinator.email ??
                      assembly.coordinator.username ??
                      "Coordinator"}
                  </Tag>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() => router.back()}
                className="bg-gray-100 hover:bg-gray-200"
              >
                Back to List
              </Button>
              <Button
                type="button"
                onClick={() =>
                  router.push(`/assemblies/${assembly.documentId}/edit`)
                }
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                Edit Assembly
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <ModernCard className="text-center p-4">
              <div className="text-3xl font-bold text-blue-600">
                {assembly.locations.length}
              </div>
              <div className="text-gray-600 font-medium">Total Locations</div>
            </ModernCard>

            <ModernCard className="text-center p-4">
              <div className="text-3xl font-bold text-indigo-600">
                {Array.isArray(assembly.blocks) ? assembly.blocks.length : 0}
              </div>
              <div className="text-gray-600 font-medium">Blocks</div>
            </ModernCard>

            <ModernCard className="text-center p-4">
              <div className="text-3xl font-bold text-amber-600">
                {Array.isArray(assembly.dispatches)
                  ? assembly.dispatches.length
                  : 0}
              </div>
              <div className="text-gray-600 font-medium">Dispatches</div>
            </ModernCard>

            <ModernCard className="text-center p-4">
              <div className="text-3xl font-bold text-green-600">
                {
                  assembly.locations.filter(
                    (loc: any) => loc.Survey_Status === "Completed",
                  ).length
                }
              </div>
              <div className="text-gray-600 font-medium">Completed Surveys</div>
            </ModernCard>
          </div>

          {/* Assembly Details */}
          <ModernCard className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Assembly Details
            </h2>
            <Descriptions column={1} className="text-sm">
              <Descriptions.Item label="Assembly Name" span={2}>
                <span className="font-semibold">{assembly.assemblyName}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Assembly Number">
                <span className="font-semibold">#{assembly.assemblyNo}</span>
              </Descriptions.Item>
              <Descriptions.Item label="State">
                {assembly.state}
              </Descriptions.Item>
              <Descriptions.Item label="District">
                {assembly.district}
              </Descriptions.Item>
              <Descriptions.Item label="Phase">
                {assembly.phase}
              </Descriptions.Item>
              <Descriptions.Item label="Election District">
                {assembly.electionDistrict || "Not specified"}
              </Descriptions.Item>
              <Descriptions.Item label="Created At">
                {new Date(assembly.createdAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Updated At">
                {new Date(assembly.updatedAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Published At">
                {new Date(assembly.publishedAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Document ID">
                <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                  {assembly.documentId}
                </code>
              </Descriptions.Item>
            </Descriptions>
          </ModernCard>

          {/* Locations Section */}
          <ModernCard className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Polling Locations ({assembly.locations.length})
              </h2>
              <Button
                onClick={() =>
                  router.push(
                    `/assemblies/${assembly.documentId}/locations/add`,
                  )
                }
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                + Add Location
              </Button>
            </div>

            {assembly.locations.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg font-medium">
                  No locations found for this assembly
                </p>
                <p className="text-gray-400 mt-2">
                  Add polling station locations to get started
                </p>
              </div>
            ) : (
              <Table
                dataSource={assembly.locations}
                columns={locationColumns}
                rowKey={(r: any) => r.id || r.PS_No}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 1000 }}
              />
            )}
          </ModernCard>

          {/* Blocks Section */}
          <ModernCard className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <Building className="w-5 h-5" />
                Blocks (
                {Array.isArray(assembly.blocks) ? assembly.blocks.length : 0})
              </h2>
              <Button
                onClick={() =>
                  router.push(`/assemblies/${assembly.documentId}/blocks/add`)
                }
                className="bg-indigo-500 hover:bg-indigo-600 text-white"
              >
                + Add Block
              </Button>
            </div>

            {Array.isArray(assembly.blocks) && assembly.blocks.length > 0 ? (
              <Table
                dataSource={assembly.blocks}
                columns={blockColumns}
                rowKey={(b: any) => b.id || b.documentId}
                pagination={{ pageSize: 10 }}
              />
            ) : (
              <div className="text-center py-8">
                <Building className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">
                  No blocks assigned to this assembly
                </p>
              </div>
            )}
          </ModernCard>

          {/* Dispatches Section */}
          <ModernCard>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <Truck className="w-5 h-5" />
                Material Dispatches (
                {Array.isArray(assembly.dispatches)
                  ? assembly.dispatches.length
                  : 0}
                )
              </h2>
              <Button
                onClick={() =>
                  router.push(
                    `/assemblies/${assembly.documentId}/dispatches/add`,
                  )
                }
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                + Add Dispatch
              </Button>
            </div>

            {Array.isArray(assembly.dispatches) &&
            assembly.dispatches.length > 0 ? (
              <Table
                dataSource={assembly.dispatches}
                columns={dispatchColumns}
                rowKey={(d: any) => d.id || d.documentId}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 1200 }}
              />
            ) : (
              <div className="text-center py-8">
                <Truck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No material dispatches recorded</p>
              </div>
            )}
          </ModernCard>
        </div>
      </main>
    </PageLayout>
  );
}
