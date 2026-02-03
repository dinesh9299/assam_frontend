"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spin, Select, message, Modal, Skeleton } from "antd";
import { useRouter } from "next/navigation";
import bpi from "@/lib/api";
import { Eye } from "lucide-react";
import api from "@/lib/api";
// import bpi from "@/lib/bpi";

export default function DistrictsPage() {
  const [districts, setDistricts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingTable, setLoadingTable] = useState(false);
  const router = useRouter();
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<any>(null);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);

  // 🔹 Fetch Districts and Users
  const fetchData = async () => {
    try {
      setLoadingTable(true);
      const [districtRes, userRes] = await Promise.all([
        bpi.get(
          "/districts?populate[district_coordinator][populate][profile]=true",
        ),
        // api.get("/users"),
        bpi.get(
          "/users?filters[role][name][$eq]=District Coordinator&populate[profile]=true",
        ),
      ]);
      setDistricts(districtRes.data.data);
      console.log("Districts:", districtRes.data.data);
      setUsers(userRes.data);
    } catch (err) {
      console.error("Error fetching data:", err);
      message.error("Failed to fetch data");
    } finally {
      setLoadingTable(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoadingInitial(true);
      await fetchData();
      setLoadingInitial(false);
    };
    loadData();
  }, []);

  const handleAssignCoordinator = async (
    districtId: string,
    userId: number,
  ) => {
    try {
      // 1️⃣ Fetch current district with relations
      const existing = await bpi.get(
        `/districts/${districtId}?populate=assemblies`,
      );

      const district = existing.data.data;

      // 2️⃣ Update ONLY coordinator but keep assemblies
      await bpi.put(`/districts/${districtId}`, {
        data: {
          district_coordinator: userId,
          assemblies: district.assemblies?.map((a: any) => a.id),
        },
      });

      message.success("Coordinator assigned successfully");
      setAssignModalOpen(false);
      setSelectedDistrict(null);
      setSelectedUser(null);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error("Failed to assign coordinator");
    }
  };

  if (loadingInitial)
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin size="large" />
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 ">
      <div className="w-full mx-auto bg-white shadow-lg rounded-2xl p-8">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Districts & Coordinators
        </h2>

        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gradient-to-b from-blue-50 to-blue-50 text-gray-800 font-semibold text-left">
                <th className="px-4 py-2">#</th>
                <th className="px-4 py-2">District Name</th>
                <th className="px-4 py-2">State</th>
                <th className="px-4 py-2">Coordinator</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingTable
                ? [...Array(5)].map((_, i) => (
                    <tr key={`skeleton-${i}`} className="border-b">
                      <td className="px-4 py-2">
                        <Skeleton active paragraph={{ rows: 0 }} />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton active paragraph={{ rows: 0 }} />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton active paragraph={{ rows: 0 }} />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton active paragraph={{ rows: 1 }} />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton active paragraph={{ rows: 0 }} />
                      </td>
                    </tr>
                  ))
                : districts.map((d, index) => (
                    <tr
                      key={d.id}
                      className="border-b hover:bg-gradient-to-b hover:from-blue-50 hover:to-blue-50 text-gray-700"
                    >
                      <td className="px-4 py-2">{index + 1}</td>
                      <td className="px-4 py-2 font-medium">
                        {d.district_name}
                      </td>
                      <td className="px-4 py-2">{d.state || "—"}</td>
                      <td className="px-4 py-2">
                        {d.district_coordinator?.profile?.Full_Name || "—"}
                        <br></br>
                        {d.district_coordinator?.username}
                        <br></br>

                        {d.district_coordinator?.profile?.Phone_Number || "—"}
                      </td>
                      {/* <td className="px-4 py-2">
                    <Select
                      style={{ width: 200 }}
                      placeholder="Select Coordinator"
                      value={d.district_coordinator?.id || undefined}
                      onChange={(val) =>
                        handleAssignCoordinator(d.documentId, val)
                      }
                    >
                      {users.map((u) => (
                        <Select.Option key={u.id} value={u.id}>
                          {u.username}
                        </Select.Option>
                      ))}
                    </Select>
                  </td> */}
                      <td className="px-4 py-2 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedDistrict(d);
                            setSelectedUser(d.district_coordinator?.id || null);
                            setAssignModalOpen(true);
                          }}
                        >
                          Assign Coordinator
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            router.push(`/districts/${d.documentId}`)
                          }
                          className="flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        title={`Assign Coordinator - ${selectedDistrict?.district_name || ""}`}
        open={assignModalOpen}
        onCancel={() => setAssignModalOpen(false)}
        onOk={() =>
          handleAssignCoordinator(selectedDistrict.documentId, selectedUser!)
        }
        // onOk={async () => {
        //   if (!selectedUser || !selectedDistrict) {
        //     message.warning("Please select a coordinator");
        //     return;
        //   }

        //   try {
        //     await api.put(`/districts/${selectedDistrict.documentId}`, {
        //       data: {
        //         district_coordinator: selectedUser,
        //       },
        //     });

        //     message.success("Coordinator assigned successfully");
        //     setAssignModalOpen(false);
        //     setSelectedDistrict(null);
        //     setSelectedUser(null);
        //     fetchData();
        //   } catch (err) {
        //     console.error(err);
        //     message.error("Failed to assign coordinator");
        //   }
        // }}
        okText="Assign"
      >
        <Select
          style={{ width: "100%" }}
          placeholder="Select District Coordinator"
          value={selectedUser}
          onChange={(val) => setSelectedUser(val)}
          showSearch
          optionFilterProp="label"
        >
          {users.map((u) => (
            <Select.Option
              key={u.id}
              value={u.id}
              label={`${u.username} (${u.email})`}
            >
              <div className="flex flex-col">
                <span className="font-medium">{u.profile?.Full_Name}</span>
                <span className="text-xs text-gray-500">{u.email}</span>
              </div>
            </Select.Option>
          ))}
        </Select>
      </Modal>
    </div>
  );
}
