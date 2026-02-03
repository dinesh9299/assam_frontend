"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Table, Tag, message, Spin, Button } from "antd";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function BoothLocationsPage() {
  const [user, setUser] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
  const ADMIN_TOKEN = process.env.NEXT_PUBLIC_AUTH_TOKEN || "";

  // Helper function for authenticated API calls
  const apiGet = async (url: string) => {
    return await axios.get(`${API_URL}/api${url}`, {
      headers: {
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
    });
  };

  // normalize possible shapes for coordinator object
  const getCoordinatorInfo = (bc: any) => {
    if (!bc) return null;
    const src = bc?.data?.attributes ?? bc?.attributes ?? bc;
    return {
      name: src?.Full_Name ?? src?.full_name ?? src?.name ?? "N/A",
      email: src?.email ?? "N/A",
      phone: src?.Phone_Number ?? src?.phone ?? "N/A",
      documentId: src?.documentId ?? src?.id ?? null,
    };
  };

  const fetchMyLocations = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) {
        message.error("No auth token found. Please login.");
        return;
      }

      // 1) Get logged-in user (users-permissions user)
      const authRes = await axios.get(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const authUser = authRes.data;
      if (!authUser?.documentId) {
        throw new Error("Auth user missing");
      }

      // 2) Get full user with profile populated
      const profileRes = await axios.get(
        `${API_URL}/users/${authUser.id}?populate=profile`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const profile = profileRes.data.profile;
      if (!profile) {
        message.error("Profile not found.");
        return;
      }

      const currentUser = { ...authUser, profile };
      setUser(currentUser);

      // 3) Fetch locations where booth_coordinator.documentId == profile.documentId
      // The booth_coordinator field points to the app-user (profile), not the auth user
      const locRes = await api.get(
        `/locations?filters[booth_coordinator][documentId][$eq]=${authUser.documentId}&populate=*&pagination[pageSize]=1000`,
      );

      const raw = locRes.data.data ?? [];
      const normalized = raw.map((r: any) => {
        const attrs = r.attributes ?? r;
        return {
          id: r.id ?? attrs.id,
          documentId: attrs.documentId ?? r.documentId,
          PS_Name: attrs.PS_Name ?? "",
          PS_No: attrs.PS_No ?? "",
          PS_Location: attrs.PS_Location ?? "",
          Latitude: attrs.Latitude ?? null,
          Longitude: attrs.Longitude ?? null,
          booth_coordinator: attrs.booth_coordinator ?? null,
          raw: r,
        };
      });

      setLocations(normalized);
    } catch (err: any) {
      console.error("Error fetching booth locations:", err);
      const errorMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        "Failed to fetch assigned locations.";
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyLocations();
  }, []);

  const columns = [
    {
      title: "Polling Station",
      dataIndex: "PS_Name",
      key: "PS_Name",
    },
    { title: "PS No", dataIndex: "PS_No", key: "PS_No" },
    { title: "Location", dataIndex: "PS_Location", key: "PS_Location" },
    // {
    //   title: "Coordinator",
    //   key: "coordinator",
    //   render: (row: any) => {
    //     const info = getCoordinatorInfo(row.booth_coordinator);
    //     if (!info) {
    //       return <Tag color="red">Unassigned</Tag>;
    //     }
    //     return (
    //       <div>
    //         <div>
    //           <b>{info.name}</b>
    //         </div>
    //         <div style={{ fontSize: 12, color: "#444" }}>
    //           <div>{info.email}</div>
    //           <div>{info.phone}</div>
    //         </div>
    //       </div>
    //     );
    //   },
    // },
    {
      title: "Action",
      key: "action",
      render: (row: any) => (
        <Button
          onClick={() => router.push(`/booth/locations/${row.documentId}`)}
        >
          View
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin tip="Loading..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-6">
      <h2 className="text-xl font-semibold mb-4">My Assigned Locations</h2>

      {locations.length === 0 ? (
        <div className="text-gray-600">No locations assigned to you.</div>
      ) : (
        <Table
          dataSource={locations}
          columns={columns}
          rowKey={(row) => row.documentId ?? row.id}
          pagination={{ pageSize: 10 }}
        />
      )}
    </div>
  );
}
