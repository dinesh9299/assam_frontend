"use client";

import React, { useEffect, useState } from "react";
import {
  Input,
  Select,
  Spin,
  Table,
  Tag,
  Button,
  Modal,
  Space,
  Skeleton,
} from "antd";
import { EyeOutlined, DeleteOutlined, EditOutlined } from "@ant-design/icons";
import api from "@/lib/api";
import { useRouter } from "next/navigation";

const { Option } = Select;

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingTable, setLoadingTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [roles, setRoles] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [total, setTotal] = useState(0);
  const [loggedInUserId, setLoggedInUserId] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const initializeData = async () => {
      try {
        // Get logged-in user ID from localStorage
        const userData = localStorage.getItem("userData");
        if (userData) {
          const user = JSON.parse(userData);
          setLoggedInUserId(user.id);
        }

        // Fetch users on initial load
        setLoadingInitial(true);
        await fetchUsersWithFilters("", "all", 1, 10, null);
        setLoadingInitial(false);
      } catch (err) {
        console.error("Error initializing data:", err);
        setLoadingInitial(false);
      }
    };

    initializeData();
    fetchRoles();
  }, []);

  // Fetch roles
  const fetchRoles = async () => {
    try {
      const res = await api.get("/users-permissions/roles");
      setRoles(res.data.roles || []);
    } catch (err) {
      console.error("Error fetching roles:", err);
    }
  };

  // Handle search
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPagination({ ...pagination, current: 1 });
    // Pass the search value directly instead of relying on state
    fetchUsersWithFilters(
      value,
      selectedRole,
      1,
      pagination.pageSize,
      loggedInUserId,
    );
  };

  // Handle role filter
  const handleRoleFilter = (value: string) => {
    setSelectedRole(value);
    setPagination({ ...pagination, current: 1 });
    // Pass the role value directly instead of relying on state
    fetchUsersWithFilters(
      searchTerm,
      value,
      1,
      pagination.pageSize,
      loggedInUserId,
    );
  };

  // Fetch users with explicit filter parameters
  const fetchUsersWithFilters = async (
    search: string,
    role: string,
    page = 1,
    pageSize = 10,
    userId: number | null = null,
  ): Promise<void> => {
    setLoadingTable(true);
    try {
      // Nested populate to get profile with createdby user details
      let url = `/users?populate[role]=true&populate[profile][populate][createdby]=*&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;

      if (search && search.trim()) {
        url += `&filters[email][$contains]=${encodeURIComponent(search.trim())}`;
      }

      if (role !== "all") {
        url += `&filters[role][id][$eq]=${Number(role)}`;
      }

      console.log("Fetching users with URL:", url);
      const res = await api.get(url);
      console.log("Raw API response:", res.data);

      // Handle different response structures
      let usersData: any[] = [];
      let totalCount = 0;

      if (Array.isArray(res.data)) {
        // Response is direct array
        usersData = res.data;
        totalCount = res.data.length;
      } else if (res.data.data && Array.isArray(res.data.data)) {
        // Response has data property
        usersData = res.data.data;
        totalCount = res.data.meta?.pagination?.total || res.data.data.length;
      }

      console.log("Processed users data:", usersData, "Total:", totalCount);

      setUsers(usersData);
      setTotal(totalCount);
      setPagination({ current: page, pageSize });
    } catch (err) {
      console.error("Error fetching users:", err);
      setUsers([]);
      setTotal(0);
    } finally {
      setLoadingTable(false);
    }
  };

  // Get role name by ID
  const getRoleName = (roleId: number) => {
    const role = roles.find((r) => r.id === roleId);
    return role?.name || "N/A";
  };

  // Get role color
  const getRoleColor = (roleName: string) => {
    const colorMap: any = {
      superadmin: "red",
      "district coordinator": "orange",
      "assembly coordinator": "blue",
      "block coordinator": "green",
      "booth coordinator": "cyan",
      authenticated: "default",
    };
    return colorMap[roleName?.toLowerCase()] || "default";
  };

  // Handle pagination change
  const handleTableChange = (newPagination: any) => {
    fetchUsersWithFilters(
      searchTerm,
      selectedRole,
      newPagination.current,
      newPagination.pageSize,
      loggedInUserId,
    );
  };

  // Table columns
  const columns = [
    {
      title: "Username",
      dataIndex: "username",
      key: "username",
      width: 150,
      render: (text: string) => <span className="font-medium">{text}</span>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      width: 200,
    },
    {
      title: "Full Name",
      key: "fullName",
      width: 150,
      render: (_: any, record: any) => record.profile?.Full_Name || "—",
    },
    {
      title: "Phone",
      key: "phone",
      width: 120,
      render: (_: any, record: any) => record.profile?.Phone_Number || "—",
    },
    {
      title: "District",
      key: "district",
      width: 150,
      render: (_: any, record: any) => record.profile?.District || "—",
    },
    {
      title: "Assembly",
      key: "assembly",
      width: 150,
      render: (_: any, record: any) => record.profile?.Assembly || "—",
    },
    {
      title: "Role",
      key: "role",
      width: 150,
      render: (_: any, record: any) => {
        const roleName = record.role?.name || "N/A";
        return (
          <Tag color={getRoleColor(roleName)} className="px-3 py-1">
            {roleName}
          </Tag>
        );
      },
    },
    {
      title: "Created By",
      key: "createdBy",
      width: 150,
      render: (_: any, record: any) => (
        <span>{record.profile?.createdby?.username || "—"}</span>
      ),
    },
    {
      title: "Status",
      key: "confirmed",
      width: 100,
      render: (_: any, record: any) => (
        <Tag color={record.confirmed ? "green" : "orange"}>
          {record.confirmed ? "Confirmed" : "Pending"}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 150,
      fixed: "right" as const,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewUser(record)}
          >
            View
          </Button>
        </Space>
      ),
    },
  ];

  // View user details
  const handleViewUser = (record: any) => {
    Modal.info({
      title: "User Details",
      width: 700,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600 text-sm">Username</p>
              <p className="font-semibold">{record.username}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Email</p>
              <p className="font-semibold">{record.email}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Full Name</p>
              <p className="font-semibold">
                {record.profile?.Full_Name || "—"}
              </p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Phone</p>
              <p className="font-semibold">
                {record.profile?.Phone_Number || "—"}
              </p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Aadhar</p>
              <p className="font-semibold">{record.profile?.Aadhar || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">State</p>
              <p className="font-semibold">{record.profile?.State || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">District</p>
              <p className="font-semibold">{record.profile?.District || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Assembly</p>
              <p className="font-semibold">{record.profile?.Assembly || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Village</p>
              <p className="font-semibold">{record.profile?.Village || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Pincode</p>
              <p className="font-semibold">{record.profile?.Pincode || "—"}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Role</p>
              <Tag color={getRoleColor(record.role?.name)}>
                {record.role?.name || "N/A"}
              </Tag>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Status</p>
              <Tag color={record.confirmed ? "green" : "orange"}>
                {record.confirmed ? "Confirmed" : "Pending"}
              </Tag>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Created By</p>
              <p className="font-semibold">
                {record.profile?.createdby?.username || "—"}
              </p>
            </div>
          </div>
        </div>
      ),
      okText: "Close",
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Users Management</h1>
          <Button
            type="primary"
            size="large"
            onClick={() => router.push("/users/add")}
            className="bg-blue-500 hover:bg-blue-600"
          >
            + Add New User
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Input
            placeholder="Search by email or username..."
            size="large"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear
          />
          <Select
            placeholder="Filter by Role"
            size="large"
            value={selectedRole}
            onChange={handleRoleFilter}
          >
            <Option value="all">All Roles</Option>
            {roles
              .filter(
                (role: any) =>
                  ![
                    "authenticated",
                    "public",
                    "Authenticated",
                    "Public",
                  ].includes(role.name),
              )
              .map((role: any) => (
                <Option key={role.id} value={role.id.toString()}>
                  {role.name}
                </Option>
              ))}
          </Select>
        </div>

        {/* Table */}
        {loadingInitial ? (
          <div className="flex justify-center items-center h-96">
            <Spin size="large" />
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={users}
            rowKey={(record) => record.id}
            loading={loadingTable}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: total,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `Total ${total} users`,
            }}
            onChange={handleTableChange}
            scroll={{ x: 1200 }}
            className="shadow-sm rounded"
          />
        )}
      </div>
    </div>
  );
}
