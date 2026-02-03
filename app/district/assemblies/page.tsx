"use client";

import React, { useEffect, useState } from "react";
import { Spin, message, Skeleton } from "antd";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useRouter } from "next/navigation";

export default function AssembliesPage() {
  const [user, setUser] = useState<any>(null);
  const [assemblies, setAssemblies] = useState<any[]>([]);
  const [district, setDistrict] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const router = useRouter();

  // 🔹 1️⃣ Get logged-in user info
  const getUser = async () => {
    try {
      const res = await api.get("/users/me?populate=*");
      setUser(res.data);
      return res.data;
    } catch (err) {
      console.error("Failed to fetch user:", err);
      message.error("Unable to fetch user details.");
      return null;
    }
  };

  // 🔹 2️⃣ Find district assigned to this coordinator
  // 🔹 2️⃣ Find district assigned to this coordinator
  const getDistrictForCoordinator = async (userData: any) => {
    try {
      const res = await api.get(
        `/districts?filters[district_coordinator][documentId][$eq]=${userData.documentId}&populate[assemblies][populate][0]=assembly_coordinator&pagination[pageSize]=1000`,
      );

      if (res.data.data.length > 0) {
        const districtData = res.data.data[0];
        setDistrict(districtData);
        setAssemblies(districtData.assemblies || []);

        // ✅ Cache the data
        sessionStorage.setItem("user", JSON.stringify(userData));
        sessionStorage.setItem("district", JSON.stringify(districtData));
        sessionStorage.setItem(
          "assemblies",
          JSON.stringify(districtData.assemblies || []),
        );
      } else {
        message.warning("No district assigned to this coordinator.");
      }
    } catch (err) {
      console.error("Error fetching district:", err);
      message.error("Failed to fetch district details.");
    } finally {
      setLoading(false);
    }
  };

  console.log("District Data:", assemblies);

  // normalize coordinator info from several possible shapes
  const getCoordinatorInfo = React.useCallback((assembly: any) => {
    const raw =
      assembly?.coordinator ??
      (Array.isArray(assembly?.coordinators)
        ? assembly.coordinators[0]
        : null) ??
      (assembly?.coordinators?.data ? assembly.coordinators.data[0] : null) ??
      assembly;

    const attrs = raw?.attributes ?? raw ?? {};
    return {
      name: attrs.Full_Name ?? attrs.full_name ?? attrs.name ?? "—",
      phone: attrs.Phone_Number ?? attrs.phone ?? "—",
      email: attrs.email ?? "—",
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoadingInitial(true);

        // 🔹 Check for cached data (makes reloads instant)
        const cachedUser = sessionStorage.getItem("user");
        const cachedDistrict = sessionStorage.getItem("district");
        const cachedAssemblies = sessionStorage.getItem("assemblies");

        if (cachedUser && cachedDistrict && cachedAssemblies) {
          setUser(JSON.parse(cachedUser));
          setDistrict(JSON.parse(cachedDistrict));
          setAssemblies(JSON.parse(cachedAssemblies));
          setLoadingInitial(false);
          return;
        }

        // 🔹 Fetch user first
        const userRes = await api.get("/users/me?populate=*");
        const userData = userRes.data;
        setUser(userData);

        // ✅ Fetch district using the helper function
        await getDistrictForCoordinator(userData);
      } catch (err) {
        console.error("Error loading data:", err);
        message.error("Failed to fetch assemblies or district.");
      } finally {
        setLoadingInitial(false);
      }
    };

    // Small delay to allow UI paint first
    const timer = setTimeout(() => loadData(), 150);
    return () => clearTimeout(timer);
  }, []);

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="w-full mx-auto bg-white rounded-2xl shadow-md p-8">
          <Skeleton active paragraph={{ rows: 1 }} className="mb-6" />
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

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 transition-all duration-300">
      <div className="w-full mx-auto bg-white rounded-2xl shadow-md p-8 hover:shadow-lg transition-all">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            Assemblies under{" "}
            <span className="text-blue-600">
              {district?.district_name || "—"}
            </span>
          </h2>
        </div>

        {assemblies.length === 0 ? (
          <p className="text-gray-500 italic">No assemblies found.</p>
        ) : (
          <div className="overflow-x-auto border rounded-lg">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gradient-to-b from-blue-50 to-blue-50 text-gray-800 font-semibold text-left">
                  <th className="px-4 py-2">#</th>
                  <th className="px-4 py-2">Assembly No</th>
                  <th className="px-4 py-2">Assembly Name</th>
                  <th className="px-4 py-2">Coordinator</th>
                  <th className="px-4 py-2">State</th>
                  <th className="px-4 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {assemblies.map((assembly: any, index: number) => {
                  const coord = getCoordinatorInfo(assembly);
                  return (
                    <tr
                      key={assembly.documentId}
                      className={`border-b hover:bg-gray-50 cursor-pointer ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="px-4 py-2">{index + 1}</td>
                      <td className="px-4 py-2">{assembly.Assembly_No}</td>
                      <td className="px-4 py-2 font-medium">
                        {assembly.Assembly_Name}
                      </td>
                      <td className="px-4 py-2">
                        <div className="text-sm font-medium">{coord.name}</div>
                        <div className="text-xs text-gray-600">
                          📞 {coord.phone}
                        </div>
                        <div className="text-xs text-gray-600">
                          ✉️ {coord.email}
                        </div>
                      </td>
                      <td className="px-4 py-2">{assembly.documentId}</td>
                      <td className="px-4 py-2">
                        <Button
                          className="bg-blue-500 hover:bg-blue-600 text-white"
                          onMouseEnter={() =>
                            router.prefetch(
                              `/district/assemblies/${assembly.documentId}`,
                            )
                          }
                          onClick={() =>
                            router.push(
                              `/district/assemblies/${assembly.documentId}`,
                            )
                          }
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
