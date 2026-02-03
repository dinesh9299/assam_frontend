// "use client";

// import React, { useEffect, useState } from "react";
// import { useParams, useRouter } from "next/navigation";
// import {
//   Button,
//   Spin,
//   Modal,
//   Input,
//   Switch,
//   Select,
//   message,
//   Image,
//   Skeleton,
// } from "antd";
// import { ArrowLeft, Edit, X, Upload, Plus } from "lucide-react";
// import { useToast } from "@/hooks/use-toast";
// import dayjs from "dayjs";
// import bpi from "@/lib/bpi";
// import api from "@/lib/api";

// interface District {
//   id: number;
//   district_name: string;
//   state: string;
// }

// interface Assembly {
//   id: number;
//   Assembly_No: number;
//   Assembly_Name: string;
//   district?: District | null;
// }

// interface Booth {
//   PS_Name: string;
//   PS_No: string;
//   assembly?: Assembly | null;
// }

// interface SurveyPhoto {
//   id: number;
//   title: string;
//   description: string;
//   image: {
//     url: string;
//     id: number;
//   } | null;
// }

// interface Survey {
//   id: number;
//   documentId: string;
//   Power_Available: boolean;
//   Network_Available: boolean;
//   site_condition: string;
//   GPS_Latitude: number | null;
//   GPS_Longitude: number | null;
//   Remarks: string;
//   survey_date: string;
//   airtel_signal: number;
//   jio_signal: number;
//   booth: Booth;
//   raised_by: {
//     email: string;
//   };
//   survey_photo: SurveyPhoto[];
// }

// interface EditPhotoEntry {
//   id?: number; // component ID (for matching)
//   file: File | null;
//   title: string;
//   description: string;
//   originalImage: { id: number; url: string } | null; // 👈 NEW
// }

// export default function SurveyDetailPage() {
//   const { id } = useParams();
//   const router = useRouter();
//   const { toast } = useToast();
//   const [survey, setSurvey] = useState<Survey | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [isEditModalOpen, setIsEditModalOpen] = useState(false);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [districtCoordinator, setDistrictCoordinator] = useState<any | null>(
//     null,
//   );

//   const baseurl = process.env.NEXT_PUBLIC_BACKEND_URL;

//   // 📝 Edit form state
//   const [editForm, setEditForm] = useState({
//     Power_Available: false,
//     Network_Available: false,
//     site_condition: "Good",
//     GPS_Latitude: "",
//     GPS_Longitude: "",
//     Remarks: "",
//     survey_date: dayjs(),
//     airtel_signal: 0,
//     jio_signal: 0,
//     survey_photo: [] as EditPhotoEntry[],
//   });

//   const fetchSurvey = async () => {
//     setLoading(true);
//     try {
//       // 🔥 Correct population for Strapi v4
//       const res = await api.get("/surveys", {
//         params: {
//           "filters[documentId][$eq]": id,

//           "populate[booth]": true,
//           "populate[booth][populate][assembly]": true,
//           "populate[booth][populate][assembly][populate][district]": true,
//           "populate[booth][populate][assembly][populate][assembly_coordinator]": true,
//           // "populate[booth][populate][assembly][populate][district][populate][district_coordinator]": true,
//           "populate[raised_by]": true,
//           "populate[survey_photo][populate][image]": true,
//         },
//       });

//       if (res.data.data.length === 0) {
//         message.error("Survey not found.");
//         router.push("/surveys");
//         return;
//       }

//       const data = res.data.data[0];

//       console.log("Fetched Survey:", data);
//       setSurvey(data);

//       const districtDocId = data.booth?.assembly?.district?.documentId;

//       if (districtDocId) {
//         fetchDistrictCoordinator(districtDocId);
//       }

//       // Prepare edit form state
//       setEditForm({
//         Power_Available: data.Power_Available,
//         Network_Available: data.Network_Available,
//         site_condition: data.site_condition,
//         GPS_Latitude: data.GPS_Latitude?.toString() || "",
//         GPS_Longitude: data.GPS_Longitude?.toString() || "",
//         Remarks: data.Remarks,
//         survey_date: dayjs(data.survey_date),
//         airtel_signal: data.airtel_signal,
//         jio_signal: data.jio_signal,
//         survey_photo: (data.survey_photo || []).map((p: any) => ({
//           id: p.id, // existing photo component ID
//           file: null,
//           title: p.title || "",
//           description: p.description || "",
//           originalImage: p.image ? { id: p.image.id, url: p.image.url } : null,
//         })),
//       });
//     } catch (err) {
//       console.error("Fetch error:", err);
//       toast({
//         variant: "destructive",
//         title: "Error",
//         description: "Failed to load survey.",
//       });
//       router.push("/surveys");
//     } finally {
//       setLoading(false);
//     }
//   };
//   const fetchDistrictCoordinator = async (districtDocumentId: string) => {
//     try {
//       const res = await api.get(`/districts/${districtDocumentId}`, {
//         params: {
//           "populate[district_coordinator]": true,
//         },
//       });

//       setDistrictCoordinator(res.data.data?.district_coordinator || null);
//     } catch (err) {
//       console.error("Failed to fetch district coordinator", err);
//     }
//   };

//   useEffect(() => {
//     if (id) fetchSurvey();
//   }, [id]);

//   const handleEditSubmit = async () => {
//     setIsSubmitting(true);
//     try {
//       // 1️⃣ Upload new photos (if any file selected)
//       const newPhotos = editForm.survey_photo.filter((p) => p.file);
//       let uploadedIds: number[] = [];

//       if (newPhotos.length > 0) {
//         const formData = new FormData();
//         newPhotos.forEach((p) => formData.append("files", p.file!));
//         const uploadRes = await bpi.post("/upload", formData, {
//           headers: { "Content-Type": "multipart/form-data" },
//         });
//         uploadedIds = uploadRes.data.map((img: any) => img.id);
//       }

//       // 2️⃣ Build updated survey_photo payload
//       const updatedPhotos = editForm.survey_photo.map((p) => {
//         if (p.file) {
//           // New photo → use newly uploaded media ID
//           return {
//             title: p.title,
//             description: p.description,
//             image: uploadedIds.length > 0 ? uploadedIds.shift() : null,
//           };
//         } else {
//           // Existing photo → find original image ID from fetched survey
//           const originalPhoto = survey?.survey_photo?.find(
//             (sp) => sp.id === p.id,
//           );
//           return {
//             title: p.title,
//             description: p.description,
//             // prefer any originalImage present on the entry, otherwise fall back to fetched data
//             image:
//               (p as any).originalImage?.id || originalPhoto?.image?.id || null,
//           };
//         }
//       });

//       // 3️⃣ Update survey
//       await api.put(`/surveys/${survey!.documentId}`, {
//         data: {
//           Power_Available: editForm.Power_Available,
//           Network_Available: editForm.Network_Available,
//           site_condition: editForm.site_condition,
//           GPS_Latitude: parseFloat(editForm.GPS_Latitude) || null,
//           GPS_Longitude: parseFloat(editForm.GPS_Longitude) || null,
//           Remarks: editForm.Remarks,
//           survey_date: editForm.survey_date.toISOString(),
//           airtel_signal: editForm.airtel_signal,
//           jio_signal: editForm.jio_signal,
//           survey_photo: updatedPhotos,
//         },
//       });

//       toast({
//         variant: "success",
//         title: "Updated",
//         description: "Survey updated successfully.",
//       });
//       setIsEditModalOpen(false);
//       fetchSurvey(); // refresh
//     } catch (err) {
//       console.error("Update error:", err);
//       toast({
//         variant: "destructive",
//         title: "Failed",
//         description: "Could not update survey.",
//       });
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const addPhotoEntry = () => {
//     setEditForm((prev) => ({
//       ...prev,
//       survey_photo: [
//         ...prev.survey_photo,
//         { file: null, title: "", description: "", originalImage: null },
//       ],
//     }));
//   };

//   const updatePhotoField = (
//     index: number,
//     field: keyof (typeof editForm.survey_photo)[0],
//     value: string | File | null,
//   ) => {
//     setEditForm((prev) => {
//       const updated = [...prev.survey_photo];
//       updated[index] = { ...updated[index], [field]: value };
//       return { ...prev, survey_photo: updated };
//     });
//   };

//   const removePhotoEntry = (index: number) => {
//     setEditForm((prev) => ({
//       ...prev,
//       survey_photo: prev.survey_photo.filter((_, i) => i !== index),
//     }));
//   };

//   if (loading) {
//     return (
//       <div className="flex justify-center items-center h-screen">
//         <Spin size="large" />
//       </div>
//     );
//   }

//   if (!survey) return null;

//   return (
//     <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6">
//       <div className="max-w-4xl mx-auto">
//         {/* Header */}
//         <div className="flex items-center justify-between mb-6">
//           <Button icon={<ArrowLeft />} onClick={() => router.back()}>
//             Back to Surveys
//           </Button>
//           <Button
//             icon={<Edit className="w-4 h-4" />}
//             onClick={() => setIsEditModalOpen(true)}
//             className="bg-blue-500 hover:bg-blue-600 text-white"
//           >
//             Edit Survey
//           </Button>
//         </div>

//         {/* Survey Details */}
//         <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
//           <h2 className="text-2xl font-bold text-gray-800">Survey Details</h2>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div>
//               <p className="font-medium text-gray-700">Booth</p>
//               <p className="text-gray-900">
//                 {survey.booth.PS_Name} (PS No: {survey.booth.PS_No})
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Assembly</p>
//               <p className="text-gray-900">
//                 {survey.booth?.assembly
//                   ? `${survey.booth.assembly.Assembly_No} - ${survey.booth.assembly.Assembly_Name}`
//                   : "—"}
//               </p>
//             </div>

//             <div>
//               <p className="font-medium text-gray-700">District</p>
//               <p className="text-gray-900">
//                 {survey.booth?.assembly?.district
//                   ? survey.booth.assembly.district.district_name
//                   : "—"}
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">District Coordinator</p>
//               {districtCoordinator ? (
//                 <div className="text-gray-900">
//                   <p>{districtCoordinator.username}</p>
//                   <p className="text-sm text-gray-600">
//                     {districtCoordinator.email}
//                   </p>
//                 </div>
//               ) : (
//                 <p className="text-gray-500">—</p>
//               )}
//             </div>

//             <div>
//               <p className="font-medium text-gray-700">Date</p>
//               <p className="text-gray-900">
//                 {dayjs(survey.survey_date).format("DD MMM YYYY")}
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Power Available</p>
//               <p className="text-gray-900">
//                 {survey.Power_Available ? "Yes" : "No"}
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Network Available</p>
//               <p className="text-gray-900">
//                 {survey.Network_Available ? "Yes" : "No"}
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Site Condition</p>
//               <p className="text-gray-900">{survey.site_condition}</p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">GPS</p>
//               <p className="text-gray-900">
//                 {survey.GPS_Latitude}, {survey.GPS_Longitude}
//               </p>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Airtel Signal</p>
//               <div className="flex space-x-1 mt-1">
//                 {[1, 2, 3, 4, 5].map((i) => (
//                   <div
//                     key={i}
//                     className={`w-4 h-4 rounded-sm ${i <= survey.airtel_signal ? "bg-green-500" : "bg-gray-300"}`}
//                   />
//                 ))}
//               </div>
//             </div>
//             <div>
//               <p className="font-medium text-gray-700">Jio Signal</p>
//               <div className="flex space-x-1 mt-1">
//                 {[1, 2, 3, 4, 5].map((i) => (
//                   <div
//                     key={i}
//                     className={`w-4 h-4 rounded-sm ${i <= survey.jio_signal ? "bg-green-500" : "bg-gray-300"}`}
//                   />
//                 ))}
//               </div>
//             </div>
//             <div className="md:col-span-2">
//               <p className="font-medium text-gray-700">Remarks</p>
//               <p className="text-gray-900">{survey.Remarks || "—"}</p>
//             </div>
//           </div>

//           {/* Photos */}
//           {survey.survey_photo?.length > 0 && (
//             <div>
//               <h3 className="font-semibold text-gray-800 mb-3">Photos</h3>
//               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//                 {survey.survey_photo?.map((p) => (
//                   <div key={p.id} className="border rounded-lg overflow-hidden">
//                     {p.image?.url && (
//                       <Image
//                         src={`${baseurl}${p.image.url}`}
//                         alt={p.title}
//                         className="w-full h-40 object-cover"
//                         preview
//                       />
//                     )}
//                     <div className="p-3">
//                       <p className="font-medium text-gray-900">{p.title}</p>
//                       {p.description && (
//                         <p className="text-sm text-gray-600 mt-1">
//                           {p.description}
//                         </p>
//                       )}
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* ✏️ Edit Modal */}
//       <Modal
//         title="Edit Survey"
//         open={isEditModalOpen}
//         onCancel={() => setIsEditModalOpen(false)}
//         footer={null}
//         width={700}
//         centered
//       >
//         <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
//           <div className="flex justify-between">
//             <span>Power Available</span>
//             <Switch
//               checked={editForm.Power_Available}
//               onChange={(val) =>
//                 setEditForm({ ...editForm, Power_Available: val })
//               }
//             />
//           </div>
//           <div className="flex justify-between">
//             <span>Network Available</span>
//             <Switch
//               checked={editForm.Network_Available}
//               onChange={(val) =>
//                 setEditForm({ ...editForm, Network_Available: val })
//               }
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-medium mb-1">
//               Site Condition
//             </label>
//             <Select
//               style={{ width: "100%" }}
//               value={editForm.site_condition}
//               onChange={(val) =>
//                 setEditForm({ ...editForm, site_condition: val })
//               }
//             >
//               <Select.Option value="Good">Good</Select.Option>
//               <Select.Option value="Average">Average</Select.Option>
//               <Select.Option value="Poor">Poor</Select.Option>
//             </Select>
//           </div>

//           {/* Signal Strength */}
//           <div>
//             <label className="block text-sm font-medium mb-2">
//               📶 Mobile Network Signal Strength
//             </label>
//             <div className="space-y-3">
//               {(["Airtel", "Jio"] as const).map((provider) => {
//                 const current =
//                   provider === "Airtel"
//                     ? editForm.airtel_signal
//                     : editForm.jio_signal;
//                 return (
//                   <div
//                     key={provider}
//                     className="flex items-center justify-between border rounded-md px-3 py-2"
//                   >
//                     <span className="font-medium text-gray-700">
//                       {provider}
//                     </span>
//                     <div className="flex space-x-1">
//                       {[1, 2, 3, 4, 5].map((level) => (
//                         <div
//                           key={level}
//                           onClick={() =>
//                             setEditForm({
//                               ...editForm,
//                               ...(provider === "Airtel"
//                                 ? { airtel_signal: level }
//                                 : { jio_signal: level }),
//                             })
//                           }
//                           className={`w-4 h-4 cursor-pointer rounded-sm ${level <= current ? "bg-green-500" : "bg-gray-300"}`}
//                         />
//                       ))}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>

//           <div className="grid grid-cols-2 gap-3">
//             <div>
//               <label className="block text-sm font-medium mb-1">
//                 GPS Latitude
//               </label>
//               <Input
//                 value={editForm.GPS_Latitude}
//                 onChange={(e) =>
//                   setEditForm({ ...editForm, GPS_Latitude: e.target.value })
//                 }
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium mb-1">
//                 GPS Longitude
//               </label>
//               <Input
//                 value={editForm.GPS_Longitude}
//                 onChange={(e) =>
//                   setEditForm({ ...editForm, GPS_Longitude: e.target.value })
//                 }
//               />
//             </div>
//           </div>

//           {/* Photo Entries */}
//           <div>
//             <label className="block text-sm font-medium mb-2">Photos</label>
//             <div className="space-y-3">
//               {editForm.survey_photo.map((photo, index) => (
//                 <div
//                   key={photo.id ?? `new-${index}`}
//                   className="border rounded p-3 bg-gray-50"
//                 >
//                   <div className="flex justify-between items-start mb-2">
//                     <span className="text-sm font-medium">
//                       Photo {index + 1}
//                     </span>
//                     {index > 0 && (
//                       <button
//                         type="button"
//                         onClick={() => removePhotoEntry(index)}
//                         className="text-red-500 hover:text-red-700"
//                       >
//                         <X className="w-4 h-4" />
//                       </button>
//                     )}
//                   </div>
//                   <Input
//                     placeholder="Title"
//                     value={photo.title}
//                     onChange={(e) =>
//                       updatePhotoField(index, "title", e.target.value)
//                     }
//                     className="mb-2"
//                   />
//                   <Input
//                     placeholder="Description"
//                     value={photo.description}
//                     onChange={(e) =>
//                       updatePhotoField(index, "description", e.target.value)
//                     }
//                     className="mb-2"
//                   />
//                   <div className="flex items-center gap-2">
//                     <label className="cursor-pointer flex items-center text-blue-600 text-sm">
//                       <Upload className="w-3 h-3 mr-1" />
//                       {photo.file
//                         ? "Change Image"
//                         : photo.originalImage
//                           ? "Replace Image"
//                           : "Choose Image"}
//                       <input
//                         type="file"
//                         accept="image/*"
//                         className="hidden"
//                         onChange={(e) => {
//                           const file = e.target.files?.[0] || null;
//                           updatePhotoField(index, "file", file);
//                         }}
//                       />
//                     </label>
//                     {photo.file && (
//                       <span className="text-xs text-gray-600 truncate max-w-[100px]">
//                         {photo.file.name}
//                       </span>
//                     )}
//                   </div>
//                   {photo.file ? (
//                     <div className="mt-2 w-24 h-24">
//                       <img
//                         src={URL.createObjectURL(photo.file)}
//                         alt="preview"
//                         className="w-full h-full object-cover rounded border"
//                       />
//                     </div>
//                   ) : photo.originalImage?.url ? (
//                     <div className="mt-2 w-24 h-24">
//                       <img
//                         src={`${baseurl}${photo.originalImage.url}`}
//                         alt="existing preview"
//                         className="w-full h-full object-cover rounded border"
//                       />
//                     </div>
//                   ) : (
//                     <div className="mt-2 text-xs text-gray-500">
//                       No image selected.
//                     </div>
//                   )}
//                 </div>
//               ))}
//               <Button
//                 htmlType="button"
//                 icon={<Plus className="w-4 h-4" />}
//                 onClick={addPhotoEntry}
//                 className="w-full mt-2"
//               >
//                 Add Photo
//               </Button>
//             </div>
//           </div>

//           <div>
//             <label className="block text-sm font-medium mb-1">Remarks</label>
//             <Input.TextArea
//               rows={3}
//               value={editForm.Remarks}
//               onChange={(e) =>
//                 setEditForm({ ...editForm, Remarks: e.target.value })
//               }
//             />
//           </div>

//           <div className="flex justify-end gap-3 pt-4">
//             <Button onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
//             <Button
//               type="primary"
//               onClick={handleEditSubmit}
//               loading={isSubmitting}
//               className="bg-blue-500"
//             >
//               Save Changes
//             </Button>
//           </div>
//         </div>
//       </Modal>
//     </div>
//   );
// }

// "use client";
// import { useState } from "react";
// import { ArrowLeft, Edit, X, MapPin, Calendar } from "lucide-react";

// interface SurveyPhoto {
//   id: number;
//   title: string;
//   description: string;
//   imageUrl: string | null;
// }

// interface Survey {
//   id: number;
//   boothName: string;
//   boothNumber: string;
//   assemblyNumber: number;
//   assemblyName: string;
//   district: string;
//   coordinator: string;
//   coordinatorEmail: string;
//   date: string;
//   powerAvailable: boolean;
//   networkAvailable: boolean;
//   siteCondition: string;
//   latitude: number;
//   longitude: number;
//   airtelSignal: number;
//   jioSignal: number;
//   remarks: string;
//   photos: SurveyPhoto[];
// }

// const mockSurvey: Survey = {
//   id: 1,
//   boothName: "Government Primary School",
//   boothNumber: "PS-142",
//   assemblyNumber: 89,
//   assemblyName: "North District Central",
//   district: "Central District",
//   coordinator: "Rajesh Kumar",
//   coordinatorEmail: "rajesh.kumar@example.com",
//   date: "2024-01-15",
//   powerAvailable: true,
//   networkAvailable: true,
//   siteCondition: "Good",
//   latitude: 28.7041,
//   longitude: 77.1025,
//   airtelSignal: 4,
//   jioSignal: 3,
//   remarks:
//     "The booth location is easily accessible and has good infrastructure. Recommend for setup.",
//   photos: [
//     {
//       id: 1,
//       title: "Front View",
//       description: "Main entrance of the booth",
//       imageUrl:
//         "https://images.pexels.com/photos/256490/pexels-photo-256490.jpeg?auto=compress&cs=tinysrgb&w=800",
//     },
//     {
//       id: 2,
//       title: "Interior",
//       description: "Inside view showing available space",
//       imageUrl:
//         "https://images.pexels.com/photos/2774556/pexels-photo-2774556.jpeg?auto=compress&cs=tinysrgb&w=800",
//     },
//     {
//       id: 3,
//       title: "Power Connection",
//       description: "Available power outlets",
//       imageUrl:
//         "https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800",
//     },
//   ],
// };

// function App() {
//   const [survey] = useState<Survey>(mockSurvey);
//   const [isEditModalOpen, setIsEditModalOpen] = useState(false);
//   const [selectedImage, setSelectedImage] = useState<string | null>(null);

//   const InfoRow = ({
//     label,
//     value,
//   }: {
//     label: string;
//     value: string | React.ReactNode;
//   }) => (
//     <div className="space-y-1">
//       <div className="text-xs uppercase tracking-wide text-gray-500">
//         {label}
//       </div>
//       <div className="text-sm text-gray-900 font-medium">{value}</div>
//     </div>
//   );

//   const SignalBars = ({ strength }: { strength: number }) => (
//     <div className="flex gap-0.5 items-end h-4">
//       {[1, 2, 3, 4, 5].map((bar) => (
//         <div
//           key={bar}
//           className={`w-1 transition-colors ${
//             bar <= strength ? "bg-gray-900" : "bg-gray-300"
//           }`}
//           style={{ height: `${bar * 20}%` }}
//         />
//       ))}
//     </div>
//   );

//   return (
//     <div className="min-h-screen bg-white">
//       <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
//         <div className="flex items-center justify-between mb-8">
//           <button className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
//             <ArrowLeft className="w-4 h-4" />
//             <span>Back to surveys</span>
//           </button>
//           <button
//             onClick={() => setIsEditModalOpen(true)}
//             className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm hover:bg-gray-800 transition-colors rounded"
//           >
//             <Edit className="w-4 h-4" />
//             <span>Edit</span>
//           </button>
//         </div>

//         <div className="space-y-6">
//           <div>
//             <h1 className="text-2xl sm:text-3xl font-light text-gray-900 mb-2">
//               {survey.boothName}
//             </h1>
//             <div className="flex items-center gap-2 text-sm text-gray-600">
//               <MapPin className="w-4 h-4" />
//               <span>{survey.boothNumber}</span>
//             </div>
//           </div>

//           <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 py-6 border-t border-b border-gray-200">
//             <InfoRow
//               label="Assembly"
//               value={`${survey.assemblyNumber} - ${survey.assemblyName}`}
//             />
//             <InfoRow label="District" value={survey.district} />
//             <InfoRow
//               label="Survey Date"
//               value={
//                 <div className="flex items-center gap-1.5">
//                   <Calendar className="w-3.5 h-3.5 text-gray-500" />
//                   <span>
//                     {new Date(survey.date).toLocaleDateString("en-US", {
//                       month: "short",
//                       day: "numeric",
//                       year: "numeric",
//                     })}
//                   </span>
//                 </div>
//               }
//             />
//             <InfoRow label="Site Condition" value={survey.siteCondition} />
//           </div>

//           <div>
//             <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//               Coordinator
//             </h2>
//             <div className="bg-gray-50 rounded-lg p-4 space-y-1">
//               <div className="text-sm font-medium text-gray-900">
//                 {survey.coordinator}
//               </div>
//               <div className="text-sm text-gray-600">
//                 {survey.coordinatorEmail}
//               </div>
//             </div>
//           </div>

//           <div className="grid sm:grid-cols-2 gap-6">
//             <div>
//               <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//                 Infrastructure
//               </h2>
//               <div className="space-y-3">
//                 <div className="flex items-center justify-between py-2">
//                   <span className="text-sm text-gray-700">Power Available</span>
//                   <span
//                     className={`text-sm font-medium ${survey.powerAvailable ? "text-gray-900" : "text-gray-400"}`}
//                   >
//                     {survey.powerAvailable ? "Yes" : "No"}
//                   </span>
//                 </div>
//                 <div className="flex items-center justify-between py-2">
//                   <span className="text-sm text-gray-700">
//                     Network Available
//                   </span>
//                   <span
//                     className={`text-sm font-medium ${survey.networkAvailable ? "text-gray-900" : "text-gray-400"}`}
//                   >
//                     {survey.networkAvailable ? "Yes" : "No"}
//                   </span>
//                 </div>
//               </div>
//             </div>

//             <div>
//               <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//                 Signal Strength
//               </h2>
//               <div className="space-y-3">
//                 <div className="flex items-center justify-between py-2">
//                   <span className="text-sm text-gray-700">Airtel</span>
//                   <SignalBars strength={survey.airtelSignal} />
//                 </div>
//                 <div className="flex items-center justify-between py-2">
//                   <span className="text-sm text-gray-700">Jio</span>
//                   <SignalBars strength={survey.jioSignal} />
//                 </div>
//               </div>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//               Location
//             </h2>
//             <div className="flex items-center gap-2 text-sm text-gray-700">
//               <MapPin className="w-4 h-4 text-gray-400" />
//               <span>
//                 {survey.latitude.toFixed(4)}, {survey.longitude.toFixed(4)}
//               </span>
//             </div>
//           </div>

//           {survey.remarks && (
//             <div>
//               <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//                 Remarks
//               </h2>
//               <p className="text-sm text-gray-700 leading-relaxed">
//                 {survey.remarks}
//               </p>
//             </div>
//           )}

//           {survey.photos.length > 0 && (
//             <div>
//               <h2 className="text-xs uppercase tracking-wide text-gray-500 mb-4">
//                 Photos
//               </h2>
//               <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
//                 {survey.photos.map((photo) => (
//                   <div
//                     key={photo.id}
//                     className="group cursor-pointer"
//                     onClick={() => setSelectedImage(photo.imageUrl)}
//                   >
//                     <div className="aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden mb-3">
//                       {photo.imageUrl && (
//                         <img
//                           src={photo.imageUrl}
//                           alt={photo.title}
//                           className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
//                         />
//                       )}
//                     </div>
//                     <h3 className="text-sm font-medium text-gray-900 mb-1">
//                       {photo.title}
//                     </h3>
//                     {photo.description && (
//                       <p className="text-xs text-gray-600">
//                         {photo.description}
//                       </p>
//                     )}
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {selectedImage && (
//         <div
//           className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
//           onClick={() => setSelectedImage(null)}
//         >
//           <button
//             className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
//             onClick={() => setSelectedImage(null)}
//           >
//             <X className="w-6 h-6" />
//           </button>
//           <img
//             src={selectedImage}
//             alt="Preview"
//             className="max-w-full max-h-full object-contain"
//             onClick={(e) => e.stopPropagation()}
//           />
//         </div>
//       )}

//       {isEditModalOpen && (
//         <EditModal survey={survey} onClose={() => setIsEditModalOpen(false)} />
//       )}
//     </div>
//   );
// }

// function EditModal({
//   survey,
//   onClose,
// }: {
//   survey: Survey;
//   onClose: () => void;
// }) {
//   const [formData, setFormData] = useState({
//     powerAvailable: survey.powerAvailable,
//     networkAvailable: survey.networkAvailable,
//     siteCondition: survey.siteCondition,
//     latitude: survey.latitude.toString(),
//     longitude: survey.longitude.toString(),
//     airtelSignal: survey.airtelSignal,
//     jioSignal: survey.jioSignal,
//     remarks: survey.remarks,
//   });

//   const Toggle = ({
//     label,
//     checked,
//     onChange,
//   }: {
//     label: string;
//     checked: boolean;
//     onChange: (checked: boolean) => void;
//   }) => (
//     <div className="flex items-center justify-between py-3">
//       <span className="text-sm text-gray-700">{label}</span>
//       <button
//         onClick={() => onChange(!checked)}
//         className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
//           checked ? "bg-gray-900" : "bg-gray-300"
//         }`}
//       >
//         <span
//           className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
//             checked ? "translate-x-6" : "translate-x-1"
//           }`}
//         />
//       </button>
//     </div>
//   );

//   return (
//     <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
//       <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-lg font-medium text-gray-900">Edit Survey</h2>
//           <button
//             onClick={onClose}
//             className="text-gray-400 hover:text-gray-600 transition-colors"
//           >
//             <X className="w-5 h-5" />
//           </button>
//         </div>

//         <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
//           <div>
//             <h3 className="text-xs uppercase tracking-wide text-gray-500 mb-3">
//               Infrastructure
//             </h3>
//             <div className="bg-gray-50 rounded-lg px-4 divide-y divide-gray-200">
//               <Toggle
//                 label="Power Available"
//                 checked={formData.powerAvailable}
//                 onChange={(val) =>
//                   setFormData({ ...formData, powerAvailable: val })
//                 }
//               />
//               <Toggle
//                 label="Network Available"
//                 checked={formData.networkAvailable}
//                 onChange={(val) =>
//                   setFormData({ ...formData, networkAvailable: val })
//                 }
//               />
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs uppercase tracking-wide text-gray-500 mb-2">
//               Site Condition
//             </label>
//             <select
//               value={formData.siteCondition}
//               onChange={(e) =>
//                 setFormData({ ...formData, siteCondition: e.target.value })
//               }
//               className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
//             >
//               <option value="Good">Good</option>
//               <option value="Average">Average</option>
//               <option value="Poor">Poor</option>
//             </select>
//           </div>

//           <div>
//             <h3 className="text-xs uppercase tracking-wide text-gray-500 mb-3">
//               Signal Strength
//             </h3>
//             <div className="space-y-4">
//               {(["Airtel", "Jio"] as const).map((provider) => {
//                 const key =
//                   provider === "Airtel" ? "airtelSignal" : "jioSignal";
//                 return (
//                   <div
//                     key={provider}
//                     className="bg-gray-50 rounded-lg px-4 py-3"
//                   >
//                     <div className="flex items-center justify-between">
//                       <span className="text-sm text-gray-700">{provider}</span>
//                       <div className="flex gap-1">
//                         {[1, 2, 3, 4, 5].map((level) => (
//                           <button
//                             key={level}
//                             onClick={() =>
//                               setFormData({ ...formData, [key]: level })
//                             }
//                             className={`w-6 h-6 rounded transition-colors ${
//                               level <= formData[key]
//                                 ? "bg-gray-900"
//                                 : "bg-gray-300"
//                             }`}
//                           />
//                         ))}
//                       </div>
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>

//           <div className="grid grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs uppercase tracking-wide text-gray-500 mb-2">
//                 Latitude
//               </label>
//               <input
//                 type="text"
//                 value={formData.latitude}
//                 onChange={(e) =>
//                   setFormData({ ...formData, latitude: e.target.value })
//                 }
//                 className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
//               />
//             </div>
//             <div>
//               <label className="block text-xs uppercase tracking-wide text-gray-500 mb-2">
//                 Longitude
//               </label>
//               <input
//                 type="text"
//                 value={formData.longitude}
//                 onChange={(e) =>
//                   setFormData({ ...formData, longitude: e.target.value })
//                 }
//                 className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
//               />
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs uppercase tracking-wide text-gray-500 mb-2">
//               Remarks
//             </label>
//             <textarea
//               rows={4}
//               value={formData.remarks}
//               onChange={(e) =>
//                 setFormData({ ...formData, remarks: e.target.value })
//               }
//               className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent resize-none"
//             />
//           </div>
//         </div>

//         <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
//           <button
//             onClick={onClose}
//             className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 transition-colors"
//           >
//             Cancel
//           </button>
//           <button
//             onClick={onClose}
//             className="px-4 py-2 bg-gray-900 text-white text-sm hover:bg-gray-800 transition-colors rounded"
//           >
//             Save Changes
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default App;

"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Button,
  Spin,
  Modal,
  Input,
  Switch,
  Select,
  message,
  Image,
} from "antd";
import {
  ArrowLeft,
  Edit3,
  X,
  Upload,
  Plus,
  MapPin,
  Calendar,
  SignalMedium,
  SignalHigh,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import dayjs from "dayjs";
import bpi from "@/lib/bpi";
import api from "@/lib/api";

// ... (Interfaces remain the same as your original code)

export default function SurveyDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [survey, setSurvey] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [districtCoordinator, setDistrictCoordinator] = useState<any | null>(
    null,
  );

  const baseurl = process.env.NEXT_PUBLIC_BACKEND_URL;

  // Edit form state
  const [editForm, setEditForm] = useState<any>({
    Power_Available: false,
    Network_Available: false,
    site_condition: "Good",
    GPS_Latitude: "",
    GPS_Longitude: "",
    Remarks: "",
    survey_date: dayjs(),
    airtel_signal: 0,
    jio_signal: 0,
    survey_photo: [],
  });

  const addPhotoEntry = () => {
    setEditForm((prev) => ({
      ...prev,
      survey_photo: [
        ...prev.survey_photo,
        { file: null, title: "", description: "", originalImage: null },
      ],
    }));
  };

  const updatePhotoField = (
    index: number,
    field: keyof (typeof editForm.survey_photo)[0],
    value: string | File | null,
  ) => {
    setEditForm((prev) => {
      const updated = [...prev.survey_photo];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, survey_photo: updated };
    });
  };

  const removePhotoEntry = (index: number) => {
    setEditForm((prev) => ({
      ...prev,
      survey_photo: prev.survey_photo.filter((_, i) => i !== index),
    }));
  };

  const handleEditSubmit = async () => {
    setIsSubmitting(true);
    try {
      // 1️⃣ Upload new photos (if any file selected)
      const newPhotos = editForm.survey_photo.filter((p) => p.file);
      let uploadedIds: number[] = [];

      if (newPhotos.length > 0) {
        const formData = new FormData();
        newPhotos.forEach((p) => formData.append("files", p.file!));
        const uploadRes = await bpi.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        uploadedIds = uploadRes.data.map((img: any) => img.id);
      }

      // 2️⃣ Build updated survey_photo payload
      const updatedPhotos = editForm.survey_photo.map((p) => {
        if (p.file) {
          // New photo → use newly uploaded media ID
          return {
            title: p.title,
            description: p.description,
            image: uploadedIds.length > 0 ? uploadedIds.shift() : null,
          };
        } else {
          // Existing photo → find original image ID from fetched survey
          const originalPhoto = survey?.survey_photo?.find(
            (sp) => sp.id === p.id,
          );
          return {
            title: p.title,
            description: p.description,
            // prefer any originalImage present on the entry, otherwise fall back to fetched data
            image:
              (p as any).originalImage?.id || originalPhoto?.image?.id || null,
          };
        }
      });

      // 3️⃣ Update survey
      await api.put(`/surveys/${survey!.documentId}`, {
        data: {
          Power_Available: editForm.Power_Available,
          Network_Available: editForm.Network_Available,
          site_condition: editForm.site_condition,
          GPS_Latitude: parseFloat(editForm.GPS_Latitude) || null,
          GPS_Longitude: parseFloat(editForm.GPS_Longitude) || null,
          Remarks: editForm.Remarks,
          survey_date: editForm.survey_date.toISOString(),
          airtel_signal: editForm.airtel_signal,
          jio_signal: editForm.jio_signal,
          survey_photo: updatedPhotos,
        },
      });

      toast({
        variant: "success",
        title: "Updated",
        description: "Survey updated successfully.",
      });
      setIsEditModalOpen(false);
      fetchSurvey(); // refresh
    } catch (err) {
      console.error("Update error:", err);
      toast({
        variant: "destructive",
        title: "Failed",
        description: "Could not update survey.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchSurvey = async () => {
    setLoading(true);
    try {
      const res = await api.get("/surveys", {
        params: {
          "filters[documentId][$eq]": id,
          "populate[booth]": true,
          "populate[booth][populate][assembly]": true,
          "populate[booth][populate][assembly][populate][district]": true,
          "populate[booth][populate][assembly][populate][assembly_coordinator]": true,
          "populate[raised_by]": true,
          "populate[survey_photo][populate][image]": true,
        },
      });

      if (res.data.data.length === 0) {
        message.error("Survey not found.");
        router.push("/surveys");
        return;
      }

      const data = res.data.data[0];
      setSurvey(data);

      const districtDocId = data.booth?.assembly?.district?.documentId;
      if (districtDocId) fetchDistrictCoordinator(districtDocId);

      setEditForm({
        Power_Available: data.Power_Available,
        Network_Available: data.Network_Available,
        site_condition: data.site_condition,
        GPS_Latitude: data.GPS_Latitude?.toString() || "",
        GPS_Longitude: data.GPS_Longitude?.toString() || "",
        Remarks: data.Remarks,
        survey_date: dayjs(data.survey_date),
        airtel_signal: data.airtel_signal,
        jio_signal: data.jio_signal,
        survey_photo: (data.survey_photo || []).map((p: any) => ({
          id: p.id,
          file: null,
          title: p.title || "",
          description: p.description || "",
          originalImage: p.image ? { id: p.image.id, url: p.image.url } : null,
        })),
      });
    } catch (err) {
      console.error(err);
      router.push("/surveys");
    } finally {
      setLoading(false);
    }
  };

  const fetchDistrictCoordinator = async (districtDocumentId: string) => {
    try {
      const res = await api.get(`/districts/${districtDocumentId}`, {
        params: { "populate[district_coordinator]": true },
      });
      setDistrictCoordinator(res.data.data?.district_coordinator || null);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (id) fetchSurvey();
  }, [id]);

  // Helper for Signal Icons
  const SignalIcon = ({ strength }: { strength: number }) => (
    <div className="flex items-end gap-0.5 h-4">
      {[1, 2, 3, 4, 5].map((bar) => (
        <div
          key={bar}
          className={`w-1 rounded-t-sm ${bar <= strength ? "bg-black" : "bg-gray-200"}`}
          style={{ height: `${bar * 20}%` }}
        />
      ))}
    </div>
  );

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin size="large" />
      </div>
    );
  if (!survey) return null;

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* --- Top Navigation --- */}
        <button
          onClick={() => router.back()}
          className="flex items-center text-slate-500 hover:text-slate-800 text-sm mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to surveys
        </button>

        {/* --- Header Section --- */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-semibold text-slate-800 mb-1">
              {survey.booth.PS_Name}
            </h1>
            <div className="flex items-center text-slate-500 text-sm">
              <MapPin className="w-3.5 h-3.5 mr-1" />
              {survey.booth.PS_No}
            </div>
          </div>
          <Button
            onClick={() => setIsEditModalOpen(true)}
            className="flex items-center bg-[#1a1a1a] hover:bg-black text-white border-none h-10 px-6 rounded-md"
          >
            <Edit3 className="w-4 h-4 mr-2" /> Edit
          </Button>
        </div>

        <hr className="border-slate-100 mb-8" />

        {/* --- Stats Row --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
              Assembly
            </p>
            <p className="text-sm font-medium">
              {survey.booth?.assembly
                ? `${survey.booth.assembly.Assembly_No} - ${survey.booth.assembly.Assembly_Name}`
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
              District
            </p>
            <p className="text-sm font-medium">
              {survey.booth?.assembly?.district?.district_name || "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
              Survey Date
            </p>
            <div className="flex items-center text-sm font-medium">
              <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
              {dayjs(survey.survey_date).format("MMM DD, YYYY")}
            </div>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
              Site Condition
            </p>
            <p className="text-sm font-medium">{survey.site_condition}</p>
          </div>
        </div>

        <hr className="border-slate-100 mb-8" />

        {/* --- Coordinator Section --- */}
        <div className="mb-10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-3">
            Coordinator
          </p>
          <div className="bg-slate-50/50 rounded-lg p-4 border border-slate-100 max-w-md">
            <p className="font-semibold text-slate-800">
              {districtCoordinator?.username || "Not Assigned"}
            </p>
            <p className="text-sm text-slate-500">
              {districtCoordinator?.email || ""}
            </p>
          </div>
        </div>

        {/* --- Infrastructure & Signal --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-4">
              Infrastructure
            </p>
            <div className="space-y-4">
              <div className="flex justify-between items-center max-w-xs">
                <span className="text-sm text-slate-600">Power Available</span>
                <span className="text-sm font-bold text-slate-900">
                  {survey.Power_Available ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex justify-between items-center max-w-xs">
                <span className="text-sm text-slate-600">
                  Network Available
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {survey.Network_Available ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-4">
              Signal Strength
            </p>
            <div className="space-y-4">
              <div className="flex justify-between items-center max-w-xs">
                <span className="text-sm text-slate-600">Airtel</span>
                <SignalIcon strength={survey.airtel_signal} />
              </div>
              <div className="flex justify-between items-center max-w-xs">
                <span className="text-sm text-slate-600">Jio</span>
                <SignalIcon strength={survey.jio_signal} />
              </div>
            </div>
          </div>
        </div>

        {/* --- Location --- */}
        <div className="mb-10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-3">
            Location
          </p>
          <div className="flex items-center text-sm text-slate-700">
            <MapPin className="w-4 h-4 mr-2 text-slate-400" />
            {survey.GPS_Latitude}, {survey.GPS_Longitude}
          </div>
        </div>

        {/* --- Remarks --- */}
        <div className="mb-12">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-3">
            Remarks
          </p>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            {survey.Remarks || "No remarks provided."}
          </p>
        </div>

        {/* --- Photos --- */}
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-4">
            Photos
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {survey.survey_photo?.map((p: any) => (
              <div key={p.id} className="group cursor-pointer">
                <div className="rounded-xl overflow-hidden mb-3 border border-slate-100 shadow-sm transition-shadow hover:shadow-md">
                  <Image
                    src={`${baseurl}${p.image?.url}`}
                    alt={p.title}
                    className="w-1/2 object-cover"
                    preview
                  />
                </div>
                <p className="text-sm font-bold text-slate-900 mb-0.5">
                  {p.title}
                </p>
                <p className="text-xs text-slate-500 line-clamp-2">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- Keep your existing Edit Modal Logic here --- */}
      <Modal
        title="Edit Survey"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
        width={700}
        centered
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="flex justify-between">
            <span>Power Available</span>
            <Switch
              checked={editForm.Power_Available}
              onChange={(val) =>
                setEditForm({ ...editForm, Power_Available: val })
              }
            />
          </div>
          <div className="flex justify-between">
            <span>Network Available</span>
            <Switch
              checked={editForm.Network_Available}
              onChange={(val) =>
                setEditForm({ ...editForm, Network_Available: val })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Site Condition
            </label>
            <Select
              style={{ width: "100%" }}
              value={editForm.site_condition}
              onChange={(val) =>
                setEditForm({ ...editForm, site_condition: val })
              }
            >
              <Select.Option value="Good">Good</Select.Option>
              <Select.Option value="Average">Average</Select.Option>
              <Select.Option value="Poor">Poor</Select.Option>
            </Select>
          </div>

          {/* Signal Strength */}
          <div>
            <label className="block text-sm font-medium mb-2">
              📶 Mobile Network Signal Strength
            </label>
            <div className="space-y-3">
              {(["Airtel", "Jio"] as const).map((provider) => {
                const current =
                  provider === "Airtel"
                    ? editForm.airtel_signal
                    : editForm.jio_signal;
                return (
                  <div
                    key={provider}
                    className="flex items-center justify-between border rounded-md px-3 py-2"
                  >
                    <span className="font-medium text-gray-700">
                      {provider}
                    </span>
                    <div className="flex space-x-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          onClick={() =>
                            setEditForm({
                              ...editForm,
                              ...(provider === "Airtel"
                                ? { airtel_signal: level }
                                : { jio_signal: level }),
                            })
                          }
                          className={`w-4 h-4 cursor-pointer rounded-sm ${level <= current ? "bg-green-500" : "bg-gray-300"}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                GPS Latitude
              </label>
              <Input
                value={editForm.GPS_Latitude}
                onChange={(e) =>
                  setEditForm({ ...editForm, GPS_Latitude: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                GPS Longitude
              </label>
              <Input
                value={editForm.GPS_Longitude}
                onChange={(e) =>
                  setEditForm({ ...editForm, GPS_Longitude: e.target.value })
                }
              />
            </div>
          </div>

          {/* Photo Entries */}
          <div>
            <label className="block text-sm font-medium mb-2">Photos</label>
            <div className="space-y-3">
              {editForm.survey_photo.map((photo, index) => (
                <div
                  key={photo.id ?? `new-${index}`}
                  className="border rounded p-3 bg-gray-50"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-medium">
                      Photo {index + 1}
                    </span>
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removePhotoEntry(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <Input
                    placeholder="Title"
                    value={photo.title}
                    onChange={(e) =>
                      updatePhotoField(index, "title", e.target.value)
                    }
                    className="mb-2"
                  />
                  <Input
                    placeholder="Description"
                    value={photo.description}
                    onChange={(e) =>
                      updatePhotoField(index, "description", e.target.value)
                    }
                    className="mb-2"
                  />
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer flex items-center text-blue-600 text-sm">
                      <Upload className="w-3 h-3 mr-1" />
                      {photo.file
                        ? "Change Image"
                        : photo.originalImage
                          ? "Replace Image"
                          : "Choose Image"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          updatePhotoField(index, "file", file);
                        }}
                      />
                    </label>
                    {photo.file && (
                      <span className="text-xs text-gray-600 truncate max-w-[100px]">
                        {photo.file.name}
                      </span>
                    )}
                  </div>
                  {photo.file ? (
                    <div className="mt-2 w-24 h-24">
                      <img
                        src={URL.createObjectURL(photo.file)}
                        alt="preview"
                        className="w-full h-full object-cover rounded border"
                      />
                    </div>
                  ) : photo.originalImage?.url ? (
                    <div className="mt-2 w-24 h-24">
                      <img
                        src={`${baseurl}${photo.originalImage.url}`}
                        alt="existing preview"
                        className="w-full h-full object-cover rounded border"
                      />
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-gray-500">
                      No image selected.
                    </div>
                  )}
                </div>
              ))}
              <Button
                htmlType="button"
                icon={<Plus className="w-4 h-4" />}
                onClick={addPhotoEntry}
                className="w-full mt-2"
              >
                Add Photo
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Remarks</label>
            <Input.TextArea
              rows={3}
              value={editForm.Remarks}
              onChange={(e) =>
                setEditForm({ ...editForm, Remarks: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button
              type="primary"
              onClick={handleEditSubmit}
              loading={isSubmitting}
              className="bg-blue-500"
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
