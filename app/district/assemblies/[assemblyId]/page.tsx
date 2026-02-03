"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Spin, message, Select, Input, Pagination, Skeleton } from "antd";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

export default function AssemblyDetailsPage() {
  const { assemblyId } = useParams();
  const router = useRouter();

  // 🔹 States
  const [user, setUser] = useState<any>(null);
  const [assembly, setAssembly] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [selectedCoordinators, setSelectedCoordinators] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [editingCoordinators, setEditingCoordinators] = useState(false);
  const [searchPSNo, setSearchPSNo] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ⚡ Utility: Cached filtering + pagination (memoized)
  const filteredLocations = useMemo(() => {
    return locations.filter((loc) =>
      searchPSNo
        ? loc.PS_No?.toString().toLowerCase().includes(searchPSNo.toLowerCase())
        : true,
    );
  }, [locations, searchPSNo]);

  const paginatedLocations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLocations.slice(start, start + pageSize);
  }, [filteredLocations, currentPage, pageSize]);

  // ✅ Fetch logged-in user
  const fetchUser = async () => {
    try {
      // Get from localStorage
      const userData = localStorage.getItem("userData");
      if (userData) {
        const user = JSON.parse(userData);
        console.log("User from localStorage:", user);
        setUser(user);
        return user;
      }

      // Fallback to API
      const res = await api.get("/users/me");
      setUser(res.data);
      return res.data;
    } catch (err) {
      console.error("Error fetching user:", err);
      message.error("Failed to fetch user details.");
      return null;
    }
  };

  // ✅ Fetch assembly with coordinators + locations
  const fetchAssemblyDetails = async () => {
    try {
      const res = await api.get(
        `/assemblies/${assemblyId}?populate[locations]=true&populate[assembly_coordinator]=true`,
      );
      const data = res.data.data;

      if (!data) {
        message.error("Assembly not found");
        router.back();
        return;
      }

      console.log("Assembly Details:", data);
      setAssembly(data);
      setLocations(data.locations || []);

      // Extract assigned coordinator documentId (single object, not array)
      const coordinatorId = data.assembly_coordinator?.documentId || null;
      console.log("Extracted coordinator ID:", coordinatorId);
      setSelectedCoordinators(coordinatorId);
      setEditingCoordinators(false);
    } catch (err) {
      console.error("Failed to fetch assembly details:", err);
      message.error("Failed to load assembly details.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch app-users created by logged-in user (from app-user collection, not users)
  const fetchCoordinators = async (userDocId: string) => {
    try {
      // Fetch from /app-users since profile data is there, not in /users
      // users collection only has: username, password, email
      // app-users collection has: Full_Name, Phone_Number, Aadhar, etc.
      let url = `/app-users?populate=*&pagination[page]=1&pagination[pageSize]=100`;

      // Filter by createdby documentId
      url += `&filters[createdby][documentId][$eq]=${userDocId}`;

      console.log("Fetching coordinators from app-users with URL:", url);

      const res = await api.get(url);
      const items = res.data.data || [];

      console.log("Fetched app-users created by:", userDocId, items);
      setCoordinators(items);
    } catch (err) {
      console.error("Error fetching coordinators:", err);
      message.error("Failed to fetch coordinators.");
    }
  };

  // ✅ Assign (or reassign) coordinators
  const handleAssignCoordinators = async (selectedAppUserId: string) => {
    try {
      // selectedAppUserId is from app-users collection
      // Need to find the linked user record and get its documentId

      // Find the selected app-user
      const selectedAppUser = coordinators.find(
        (c: any) =>
          c.documentId === selectedAppUserId || c.id === selectedAppUserId,
      );

      if (!selectedAppUser) {
        message.error("Selected coordinator not found");
        return;
      }

      // Find the user that has this app-user as their profile
      // Fetch users with this app-user linked
      const userRes = await api.get(
        `/users?filters[profile][id][$eq]=${selectedAppUser.id}&pagination[pageSize]=1`,
      );

      const linkedUser = userRes.data?.[0];
      if (!linkedUser) {
        message.error("User record not found for this coordinator");
        return;
      }

      const userDocId = linkedUser.documentId;
      console.log(
        "Selected app-user:",
        selectedAppUserId,
        "→ Linked user:",
        userDocId,
      );

      setSelectedCoordinators(selectedAppUserId);
      await api.put(`/assemblies/${assemblyId}`, {
        data: {
          assembly_coordinator: userDocId, // Link to user documentId, not app-user
        },
      });

      console.log("Assigned coordinator user documentId:", userDocId);

      message.success("Coordinators updated successfully!");
      setEditingCoordinators(false);
      fetchAssemblyDetails(); // refresh data
    } catch (err) {
      console.error("Error assigning coordinators:", err);
      message.error("Failed to update coordinators.");
    }
  };

  // ✅ Initial load: user → assembly + coordinators
  useEffect(() => {
    (async () => {
      setLoadingInitial(true);
      const userData = await fetchUser();
      console.log("Fetched user:", userData);

      await fetchAssemblyDetails();

      if (userData?.documentId) {
        await fetchCoordinators(userData.documentId);
      } else {
        message.warning("User documentId missing — cannot fetch coordinators.");
      }
      setLoadingInitial(false);
    })();
  }, [assemblyId]);

  // ✅ Loading state
  if (loadingInitial) {
    return (
      <div className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-6xl mx-auto bg-white shadow-md rounded-2xl p-8">
          <Skeleton active paragraph={{ rows: 1 }} className="mb-6" />
          <Skeleton active paragraph={{ rows: 2 }} className="mb-6" />
          <Skeleton active paragraph={{ rows: 1 }} className="mb-4" />
          <div className="overflow-x-auto border rounded-lg">
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} active paragraph={{ rows: 1 }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ✅ Main Render
  return (
    <div className="bg-gray-50 min-h-screen p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-md rounded-2xl p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            Locations under{" "}
            <span className="text-blue-600">
              {assembly?.Assembly_Name || "—"}
            </span>
          </h2>
          <Button
            className="bg-gray-200 hover:bg-gray-300 text-gray-800"
            onClick={() => router.back()}
          >
            ← Back
          </Button>
        </div>

        {/* Coordinator Section */}
        <div className="mb-6">
          <p className="font-semibold mb-2 text-gray-700">Coordinator:</p>
          {selectedCoordinators && !editingCoordinators ? (
            (() => {
              const assignedId = selectedCoordinators;
              const assigned = coordinators.find(
                (c: any) => c.id === assignedId || c.documentId === assignedId,
              );

              // app-users fields: Full_Name, Phone_Number, email
              const name = assigned?.Full_Name ?? assigned?.email ?? "—";
              const phone = assigned?.Phone_Number ?? "—";
              const email = assigned?.email ?? "—";

              return (
                <div className="flex items-center justify-between bg-gray-50 p-4 rounded-md">
                  <div>
                    <div className="text-lg font-medium text-gray-800">
                      {name}
                    </div>
                    <div className="text-sm text-gray-600">📞 {phone}</div>
                    <div className="text-sm text-gray-600">✉️ {email}</div>
                  </div>
                  <Button
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                    onClick={() => setEditingCoordinators(true)}
                  >
                    Change
                  </Button>
                </div>
              );
            })()
          ) : (
            <div>
              <p className="mb-2 text-sm text-gray-600">
                Select a coordinator:
              </p>
              <Select
                style={{ width: 400 }}
                placeholder="Select a coordinator"
                value={selectedCoordinators || undefined}
                onChange={handleAssignCoordinators}
                optionFilterProp="children"
              >
                {coordinators.map((coord: any) => {
                  const name = coord.Full_Name ?? coord.email ?? "Unnamed";
                  const value = coord.documentId ?? coord.id;
                  return (
                    <Select.Option key={value} value={value}>
                      {name}
                    </Select.Option>
                  );
                })}
              </Select>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="mb-4">
          <Input
            placeholder="Search by PS Number"
            value={searchPSNo}
            onChange={(e) => {
              setSearchPSNo(e.target.value);
              setCurrentPage(1);
            }}
            style={{ width: 250 }}
          />
        </div>

        {/* Locations Table */}
        {locations.length === 0 ? (
          <p className="text-gray-500 italic">No locations found.</p>
        ) : (
          <div className="overflow-x-auto border rounded-lg">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="bg-blue-100 text-gray-800 font-semibold text-left">
                  <th className="px-4 py-2">#</th>
                  <th className="px-4 py-2">Polling Station Name</th>
                  <th className="px-4 py-2">Location (Village)</th>
                  <th className="px-4 py-2">Latitude</th>
                  <th className="px-4 py-2">Longitude</th>
                  <th className="px-4 py-2">PS No</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLocations.map((loc, index) => (
                  <tr
                    key={loc.documentId}
                    className="border-b hover:bg-gray-50 cursor-pointer"
                    onClick={() =>
                      router.push(`/district/locations/${loc.documentId}`)
                    }
                  >
                    <td className="px-4 py-2">
                      {(currentPage - 1) * pageSize + index + 1}
                    </td>
                    <td className="px-4 py-2 font-medium">
                      {loc.PS_Name || "—"}
                    </td>
                    <td className="px-4 py-2">{loc.PS_Location || "—"}</td>
                    <td className="px-4 py-2">{loc.Latitude || "—"}</td>
                    <td className="px-4 py-2">{loc.Longitude || "—"}</td>
                    <td className="px-4 py-2">{loc.PS_No || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredLocations.length > 0 && (
          <div className="mt-4 flex justify-end">
            <Pagination
              current={currentPage}
              total={filteredLocations.length}
              pageSize={pageSize}
              onChange={setCurrentPage}
              onShowSizeChange={(current, size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              showSizeChanger
              showQuickJumper
            />
          </div>
        )}
      </div>
    </div>
  );
}
