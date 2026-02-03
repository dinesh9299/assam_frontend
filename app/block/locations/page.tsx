"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  Tag,
  Spin,
  message,
  Button,
  Modal,
  Select,
  Skeleton,
} from "antd";
import api from "@/lib/api";

const { Option } = Select;

export default function BlockLocationsPage() {
  const [user, setUser] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [boothCoordinators, setBoothCoordinators] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [selectedBoothCoordinator, setSelectedBoothCoordinator] = useState<
    string | null
  >(null);

  // Helper to normalize coordinator shape
  const getCoordinatorInfo = (bc: any) => {
    // Handle null, undefined, or empty array
    if (!bc || !Array.isArray(bc) || bc.length === 0) {
      return null;
    }

    // Get the first (and only) coordinator from the array
    const coordinator = bc[0];

    // Handle different possible structures
    const src =
      coordinator?.data?.attributes ?? coordinator?.attributes ?? coordinator;

    // Check if we have actual coordinator data
    if (!src || (!src.username && !src.email)) {
      return null;
    }

    return {
      name: src?.Full_Name ?? src?.username ?? src?.email ?? "N/A",
      email: src?.email ?? "N/A",
      phone: src?.Phone_Number ?? src?.phone ?? "N/A",
    };
  };

  // Replace your current columns definition with this:
  const columns = [
    { title: "Polling Station", dataIndex: "PS_Name" },
    { title: "PS No", dataIndex: "PS_No" },
    { title: "Location", dataIndex: "PS_Location" },
    {
      title: "Booth Coordinator",
      render: (loc: any) => {
        const bc = loc.booth_coordinator;

        // If empty array or null, show assign button
        if (!bc || !Array.isArray(bc) || bc.length === 0) {
          return (
            <Button
              className="bg-blue-600 text-white"
              onClick={() => {
                setSelectedLocation(loc);
                setAssignModalOpen(true);
              }}
            >
              Assign Booth Coordinator
            </Button>
          );
        }

        // Get coordinator info
        const info = getCoordinatorInfo(bc);

        // If no valid info, show assign button
        if (!info || info.name === "N/A") {
          return (
            <Button
              className="bg-blue-600 text-white"
              onClick={() => {
                setSelectedLocation(loc);
                setAssignModalOpen(true);
              }}
            >
              Assign Booth Coordinator
            </Button>
          );
        }

        return (
          <div>
            <Tag color="green" style={{ display: "block", marginBottom: 6 }}>
              {info.name}
            </Tag>
            <div style={{ fontSize: 12, color: "#444" }}>
              <div>{info.email}</div>
              {/* <div>{info.phone}</div> */}
            </div>
          </div>
        );
      },
    },
  ];

  const router = useRouter();

  // Get logged-in user ID (same as UsersPage)
  const [loggedInUserId, setLoggedInUserId] = useState<string | null>(null);

  useEffect(() => {
    setLoadingInitial(true);
    const fetchLoggedInUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          message.error("No token found. Please log in again.");
          setLoadingInitial(false);
          return;
        }

        const res = await api.get("/users/me");
        setLoggedInUserId(res.data.documentId);
        setUser(res.data);
      } catch (err) {
        console.error("Error fetching logged-in user:", err);
        message.error("Failed to fetch user data.");
        setLoadingInitial(false);
      }
    };

    fetchLoggedInUser();
  }, []);

  // Fetch locations and booth coordinators when we have the user ID
  useEffect(() => {
    if (!loggedInUserId) return;
    setLoadingInitial(true);
    fetchUserAndData(loggedInUserId);
  }, [loggedInUserId]);

  const fetchUserAndData = async (userId: string) => {
    try {
      setLoading(true);

      // 1️⃣ Find their assigned block
      const blockRes = await api.get(
        `/blocks?filters[assigned_coordinator][documentId][$eq]=${userId}&populate[Assembly]=true`,
      );

      const myBlocks = blockRes.data.data || [];

      if (myBlocks.length === 0) {
        message.warning("No blocks assigned to this coordinator.");
        setLocations([]);
        return;
      }

      const blockId = myBlocks[0].documentId;

      // 2️⃣ Fetch locations with CORRECT populate (no 'user' field)
      // const locationsRes = await api.get(
      //   `/locations?filters[blocks][documentId][$eq]=${blockId}&populate[booth_coordinator]=true&pagination[pageSize]=1000`,
      // );

      // 3️⃣ Fetch booth coordinators created by this user
      // const coordinatorsRes = await api.get(
      //   `/app-users?filters[createdby][documentId][$eq]=${userId}&populate[user]=true&pagination[pageSize]=1000`,
      // );

      const [locationsRes, coordinatorsRes] = await Promise.all([
        api.get(
          `/locations?filters[blocks][documentId][$eq]=${blockId}&populate[booth_coordinator]=true&pagination[pageSize]=1000`,
        ),
        api.get(
          `/app-users?filters[createdby][documentId][$eq]=${userId}&populate[user]=true&pagination[pageSize]=1000`,
        ),
      ]);

      const allLocations = locationsRes.data.data || [];
      setLocations(allLocations);

      const createdByMe = coordinatorsRes.data.data || [];

      // 4️⃣ Collect already assigned booth coordinator IDs
      const assignedBoothIds = allLocations
        .map((loc: any) => {
          const bcArray = loc.booth_coordinator;
          if (!bcArray || !Array.isArray(bcArray) || bcArray.length === 0)
            return null;
          const bc = bcArray[0]; // booth_coordinator is an array
          return bc.documentId || bc.id || null;
        })
        .filter(Boolean);

      // 5️⃣ Filter available booth coordinators
      const availableBoothCoordinators = createdByMe.filter(
        (appUser: any) =>
          !assignedBoothIds.includes(appUser.documentId) &&
          !assignedBoothIds.includes(appUser.id),
      );

      console.log("Fetched locations:", allLocations);
      setBoothCoordinators(availableBoothCoordinators);
    } catch (err: any) {
      console.error("❌ Error fetching data:", err);
      const errorMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        "Failed to load data";
      message.error(errorMsg);
    } finally {
      setLoading(false);
      setLoadingInitial(false);
    }
  };

  const handleAssignBoothCoordinator = async () => {
    if (!selectedBoothCoordinator || !selectedLocation) {
      message.warning("Please select a booth coordinator.");
      return;
    }

    try {
      // Find the selected app-user from the coordinators list
      const selectedAppUser = boothCoordinators.find(
        (coord: any) => coord.documentId === selectedBoothCoordinator,
      );

      if (!selectedAppUser) {
        message.error("Selected coordinator not found.");
        return;
      }

      // Get the users-permissions user documentId from the app-user
      const usersPermissionsDocumentId = selectedAppUser.user?.documentId;

      if (!usersPermissionsDocumentId) {
        message.error("Coordinator does not have a valid user account.");
        return;
      }

      // Use the users-permissions user documentId for assignment
      const res = await api.put(`/locations/${selectedLocation.documentId}`, {
        data: {
          booth_coordinator: usersPermissionsDocumentId,
        },
      });

      console.log("Assignment successful:", res);

      message.success("Booth Coordinator assigned successfully!");
      setAssignModalOpen(false);
      setSelectedBoothCoordinator(null);
      setSelectedLocation(null);
      if (loggedInUserId) {
        fetchUserAndData(loggedInUserId);
      }
    } catch (err: any) {
      console.error("❌ Error assigning booth coordinator:", err);
      const errorMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        "Failed to assign booth coordinator.";
      message.error(errorMsg);
    }
  };

  if (loadingInitial)
    return (
      <div className="bg-gray-50 min-h-screen">
        <div className="w-full mx-auto bg-white rounded-2xl p-8 max-w-7xl">
          <Skeleton active paragraph={{ rows: 1 }} className="mb-6" />
          <Skeleton active paragraph={{ rows: 1 }} className="mb-6" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} active paragraph={{ rows: 1 }} />
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="w-full mx-auto bg-white rounded-2xl p-8 max-w-7xl">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          My Assigned Locations
        </h2>
        <h3 className="mb-6 text-gray-600">{user?.email || "Loading..."}</h3>

        {/* {locations.length === 0 ? (
          <p className="text-center text-gray-500 py-8">
            No locations assigned to your block yet.
          </p>
        ) : ( */}
        <Table
          dataSource={locations}
          loading={loading}
          rowKey="documentId"
          pagination={{ pageSize: 10 }}
          columns={columns}
          onRow={(record) => ({
            style: { cursor: "pointer" },
            onClick: (event) => {
              const actionable = (event.target as HTMLElement).closest(
                "button, a, input, [role='button']",
              );
              if (actionable) return;
              router.push(`/block/locations/${record.documentId}`);
            },
          })}
        />
        {/* )} */}
      </div>

      <Modal
        open={assignModalOpen}
        onCancel={() => {
          setAssignModalOpen(false);
          setSelectedLocation(null);
          setSelectedBoothCoordinator(null);
        }}
        onOk={handleAssignBoothCoordinator}
        title={
          selectedLocation
            ? `Assign Booth Coordinator — ${
                selectedLocation.PS_Name || selectedLocation.documentId
              }`
            : "Assign Booth Coordinator"
        }
      >
        <Select
          showSearch
          style={{ width: "100%" }}
          placeholder="Select Booth Coordinator"
          optionFilterProp="children"
          value={selectedBoothCoordinator || undefined}
          onChange={(val) => setSelectedBoothCoordinator(val)}
          filterOption={(input, option) =>
            (option?.children as unknown as string)
              .toLowerCase()
              .includes(input.toLowerCase())
          }
        >
          {boothCoordinators.map((coord: any) => (
            <Option key={coord.documentId} value={coord.documentId}>
              {coord.Full_Name || coord.email || coord.documentId}
            </Option>
          ))}
        </Select>
      </Modal>
    </div>
  );
}
