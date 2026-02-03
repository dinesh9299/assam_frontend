"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Plus,
  Table as TableIcon,
  Grid,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api"; // Your Axios instance pointing to http://172.30.0.200:1337
import { Select } from "antd";

interface Survey {
  id: number;
  documentId: string;
  survey_date: string;
  Power_Available: boolean;
  Network_Available: boolean;
  site_condition: string;
  survey_photo: any[];

  booth: {
    PS_Name: string;
    PS_No: string;
    assembly?: {
      Assembly_Name: string;
      district?: {
        district_name: string;
        documentId: string;
      };
      documentId: string;
    };
  };
}

export default function SurveysPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [selectedDistrict, setSelectedDistrict] = useState<
    string | undefined
  >();
  const [selectedAssembly, setSelectedAssembly] = useState<
    string | undefined
  >();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 10; // Match your backend default or adjust

  const fetchSurveys = async (
    page = 1,
    districtId?: string,
    assemblyId?: string,
  ) => {
    setLoading(true);

    try {
      const params: any = {
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,

        "populate[booth]": true,
        "populate[booth][populate][assembly]": true,
        "populate[booth][populate][assembly][populate][district]": true,
      };

      // 🔍 District filter
      if (districtId) {
        params["filters[booth][assembly][district][documentId][$eq]"] =
          districtId;
      }

      // 🔍 Assembly filter
      if (assemblyId) {
        params["filters[booth][assembly][documentId][$eq]"] = assemblyId;
      }

      const res = await api.get("/surveys", { params });

      setSurveys(res.data.data || []);

      const meta = res.data.meta.pagination;
      setTotalPages(meta.pageCount);
      setTotalItems(meta.total);
      setCurrentPage(meta.page);
    } catch (err) {
      console.error("Failed to fetch surveys", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not load surveys.",
      });
    } finally {
      setLoading(false);
    }
  };

  const [districts, setDistricts] = useState<any[]>([]);

  useEffect(() => {
    api
      .get("/districts?fields[0]=district_name&fields[1]=documentId")
      .then((res) => setDistricts(res.data.data));
  }, []);

  const [assemblies, setAssemblies] = useState<any[]>([]);

  useEffect(() => {
    if (!selectedDistrict) return;

    api
      .get("/assemblies", {
        params: {
          "filters[district][documentId][$eq]": selectedDistrict,
          "fields[0]": "Assembly_Name",
          "fields[1]": "documentId",
        },
      })
      .then((res) => setAssemblies(res.data.data));
  }, [selectedDistrict]);

  useEffect(() => {
    fetchSurveys(1);
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const filteredSurveys = surveys.filter((survey) => {
    const term = searchTerm.toLowerCase();
    return (
      survey.booth.PS_Name.toLowerCase().includes(term) ||
      survey.booth.PS_No.toLowerCase().includes(term)
    );
  });

  const goToPage = (page: number) => {
    fetchSurveys(page, selectedDistrict, selectedAssembly);
  };

  const renderTable = () => (
    <div className="rounded-lg border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gradient-to-b from-blue-50 to-blue-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Booth
              </th>
              <th className="px-4 py-3">Assembly</th>
              <th className="px-4 py-3">District</th>

              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>

              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Condition
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {filteredSurveys.map((survey) => (
              <tr
                key={survey.id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => router.push(`/surveys/${survey.documentId}`)}
              >
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900">
                    {survey.booth.PS_Name}
                  </div>
                  <div className="text-sm text-gray-500">
                    PS No: {survey.booth.PS_No}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">
                  {survey.booth?.assembly?.Assembly_Name || "—"}
                </td>

                <td className="px-4 py-3 text-sm">
                  {survey.booth?.assembly?.district?.district_name || "—"}
                </td>

                <td className="px-4 py-3 text-sm text-gray-700">
                  {new Date(survey.survey_date).toLocaleDateString()}
                </td>

                <td className="px-4 py-3 text-sm text-gray-700">
                  {survey.site_condition}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredSurveys.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">No surveys found.</div>
      )}
    </div>
  );

  const renderCards = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {filteredSurveys.map((survey) => (
        <Card
          key={survey.id}
          className="hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => router.push(`/surveys/${survey.documentId}`)}
        >
          <CardContent className="p-4">
            <div className="font-semibold text-gray-900">
              {survey.booth.PS_Name}
            </div>
            <div className="text-sm text-gray-600 mb-2">
              PS No: {survey.booth.PS_No}
            </div>

            <div className="text-sm text-gray-600 mb-2">
              District: {survey.booth?.assembly?.district?.district_name || "—"}
            </div>
            <div className="text-sm text-gray-600 mb-2">
              Assembly: {survey.booth?.assembly?.Assembly_Name || "—"}
            </div>

            <div className="text-sm text-gray-700">
              <span className="font-medium">Date:</span>{" "}
              {new Date(survey.survey_date).toLocaleDateString()}
            </div>
            <div className="text-sm text-gray-700 mt-1">
              <span className="font-medium">Photos:</span>{" "}
              {survey.survey_photo?.length || 0}
            </div>
            {survey.Remarks && (
              <div className="text-xs text-gray-500 mt-2 line-clamp-2">
                {survey.Remarks}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      {filteredSurveys.length === 0 && !loading && (
        <div className="col-span-full text-center py-8 text-gray-500">
          No surveys found.
        </div>
      )}
    </div>
  );

  const renderPagination = () => (
    <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 sm:px-6">
      <div className="text-sm text-gray-700">
        Showing{" "}
        <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span>{" "}
        to{" "}
        <span className="font-medium">
          {Math.min(currentPage * pageSize, totalItems)}
        </span>{" "}
        of <span className="font-medium">{totalItems}</span> results
      </div>
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm text-gray-700 min-w-[40px] text-center">
          {currentPage} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Surveys</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage and review all site survey records
          </p>
        </div>
        <Button
          className="bg-blue-400 hover:bg-blue-400"
          onClick={() => router.push("/surveys/new")}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Survey
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-grow max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search by booth name or PS number..."
            value={searchTerm}
            onChange={handleSearch}
            className="pl-10"
          />
        </div>
        <Select
          placeholder="Filter by District"
          value={selectedDistrict}
          onChange={(val) => {
            setSelectedDistrict(val);
            setSelectedAssembly(undefined);
            fetchSurveys(1, val);
          }}
        >
          {districts.map((d) => (
            <Select.Option key={d.documentId} value={d.documentId}>
              {d.district_name}
            </Select.Option>
          ))}
        </Select>

        <Select
          placeholder="Filter by Assembly"
          value={selectedAssembly}
          disabled={!selectedDistrict}
          onChange={(val) => {
            setSelectedAssembly(val);
            fetchSurveys(1, selectedDistrict, val);
          }}
        >
          {assemblies.map((a) => (
            <Select.Option key={a.documentId} value={a.documentId}>
              {a.Assembly_Name}
            </Select.Option>
          ))}
        </Select>

        <div className="flex items-center space-x-2">
          <Button
            variant={viewMode === "table" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("table")}
          >
            <TableIcon className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === "card" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("card")}
          >
            <Grid className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white rounded-xl border border-gray-200 shadow-sm"
      >
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : viewMode === "table" ? (
          renderTable()
        ) : (
          renderCards()
        )}

        {!loading && totalItems > 0 && renderPagination()}
      </motion.div>
    </div>
  );
}
