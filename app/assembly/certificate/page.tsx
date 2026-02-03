// // "use client";

// // import React, { useEffect, useState, useRef } from "react";
// // import axios from "axios";
// // import jsPDF from "jspdf";
// // import html2canvas from "html2canvas";
// // import { Button, Spin, message, Upload } from "antd";
// // import { UploadOutlined } from "@ant-design/icons";

// // export default function LoggedInUserCertificate() {
// //   const [user, setUser] = useState<any>(null);
// //   const [loading, setLoading] = useState(true);
// //   const [uploading, setUploading] = useState(false);
// //   const [selectedFile, setSelectedFile] = useState<File | null>(null);
// //   const [blobUrls, setBlobUrls] = useState<Record<number, string>>({});
// //   const pdfRef = useRef<HTMLDivElement>(null);

// //   const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
// //   // Convert image URL → Base64
// //   const getBase64Image = async (url: string) => {
// //     try {
// //       const response = await fetch(url, { mode: "cors" });
// //       const blob = await response.blob();
// //       return new Promise<string>((resolve, reject) => {
// //         const reader = new FileReader();
// //         reader.onloadend = () => resolve(reader.result as string);
// //         reader.onerror = reject;
// //         reader.readAsDataURL(blob);
// //       });
// //     } catch (error) {
// //       console.error("Error converting image to base64:", error);
// //       return "";
// //     }
// //   };

// //   // Fetch current user
// //   const fetchUser = async () => {
// //     try {
// //       const token = localStorage.getItem("token");
// //       if (!token) {
// //         message.error("Please login again");
// //         setLoading(false);
// //         return;
// //       }

// //       const res = await axios.get(`${API_URL}/api/users/me?populate=*`, {
// //         headers: { Authorization: `Bearer ${token}` },
// //       });

// //       console.log("USER RESPONSE:", res.data);

// //       const fetchedUser = res.data?.user || res.data?.data || res.data;

// //       if (!fetchedUser) throw new Error("Invalid user data");

// //       const photoUrl = fetchedUser.Photo?.[0]?.url
// //         ? `${API_URL}${fetchedUser.Photo[0].url}`
// //         : null;

// //       fetchedUser.base64Photo = photoUrl ? await getBase64Image(photoUrl) : "";

// //       setUser(fetchedUser);
// //     } catch (err) {
// //       console.error(err);
// //       message.error("Failed to fetch user data");
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   useEffect(() => {
// //     fetchUser();
// //   }, []);

// //   // create blob URLs for uploaded files (clean up on unmount)
// //   useEffect(() => {
// //     let mounted = true;
// //     const createBlobUrls = async () => {
// //       if (!user?.verified_certificate?.length) return;
// //       try {
// //         const pairs = await Promise.all(
// //           user.verified_certificate.map(async (file: any) => {
// //             const url = `${API_URL}${file.url}`;
// //             const res = await fetch(url, { mode: "cors" });
// //             if (!res.ok) throw new Error("Failed to fetch file");
// //             const blob = await res.blob();
// //             const blobUrl = URL.createObjectURL(blob);
// //             return { id: file.id, blobUrl };
// //           }),
// //         );
// //         if (!mounted) return;
// //         const map: Record<number, string> = {};
// //         pairs.forEach((p) => (map[p.id] = p.blobUrl));
// //         setBlobUrls(map);
// //       } catch (err) {
// //         console.error("Error creating blob URLs:", err);
// //       }
// //     };
// //     createBlobUrls();
// //     return () => {
// //       mounted = false;
// //       // revoke created URLs
// //       Object.values(blobUrls).forEach((u) => URL.revokeObjectURL(u));
// //       setBlobUrls({});
// //     };
// //   }, [user?.verified_certificate?.length]);

// //   // Download Certificate
// //   const handleDownloadCertificate = async () => {
// //     if (!pdfRef.current) return;

// //     try {
// //       const canvas = await html2canvas(pdfRef.current, { scale: 2 });
// //       const imgData = canvas.toDataURL("image/png");
// //       const pdf = new jsPDF("p", "mm", "a4");
// //       const imgProps = pdf.getImageProperties(imgData);
// //       const pdfWidth = pdf.internal.pageSize.getWidth();
// //       const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

// //       pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
// //       pdf.save(`${user.Full_Name}_Certificate.pdf`);
// //       message.success("Certificate downloaded!");
// //     } catch (err) {
// //       console.error("❌ PDF generation error:", err);
// //       message.error("Failed to generate PDF.");
// //     }
// //   };

// //   // Upload verified certificate
// //   const handleUpload = async () => {
// //     if (!selectedFile) {
// //       message.warning("Please select a file first.");
// //       return;
// //     }

// //     try {
// //       setUploading(true);
// //       const formData = new FormData();
// //       formData.append("verified_certificate", selectedFile);
// //       formData.append("documentId", user.documentId);

// //       await axios.post(`${API_URL}/api/app-user/upload-certificate`, formData, {
// //         headers: { "Content-Type": "multipart/form-data" },
// //       });

// //       message.success("✅ Verified certificate uploaded successfully!");
// //       setSelectedFile(null);
// //       fetchUser();
// //     } catch (err) {
// //       console.error("❌ Upload error:", err);
// //       message.error("Failed to upload certificate.");
// //     } finally {
// //       setUploading(false);
// //     }
// //   };

// //   if (loading)
// //     return (
// //       <div className="flex h-screen items-center justify-center">
// //         <Spin size="large" />
// //       </div>
// //     );

// //   if (!user)
// //     return (
// //       <div className="flex h-screen items-center justify-center text-red-600">
// //         No user data found.
// //       </div>
// //     );

// //   const assembly = user.assemblies?.[0]?.Assembly_Name || user.Assembly || "-";

// //   return (
// //     <div className="min-h-screen  py-10 px-6 flex justify-center">
// //       <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-3xl">
// //         {/* Header */}
// //         <div className="flex justify-between items-center mb-6">
// //           <h3 className="text-2xl font-semibold text-gray-800">
// //             Coordinator Details – {user.Full_Name}
// //           </h3>
// //           <Button
// //             className="bg-green-600 hover:bg-green-700 text-white"
// //             onClick={handleDownloadCertificate}
// //           >
// //             Download Certificate
// //           </Button>
// //         </div>

// //         {/* User Details Section (the top part you wanted to keep) */}
// //         <div className="grid grid-cols-2 gap-6 mb-8 text-gray-800">
// //           <div>
// //             <p>
// //               <b>Full Name:</b> {user.Full_Name}
// //             </p>
// //             <p>
// //               <b>Father’s Name:</b> {user.Father_Name || "-"}
// //             </p>
// //             <p>
// //               <b>Mother’s Name:</b> {user.Mother_Name || "-"}
// //             </p>
// //             <p>
// //               <b>District:</b> {user.District || "-"}
// //             </p>
// //             <p>
// //               <b>State:</b> {user.State || "-"}
// //             </p>
// //           </div>
// //           <div>
// //             <p>
// //               <b>Assembly:</b> {assembly}
// //             </p>
// //             <p>
// //               <b>Village:</b> {user.Village || "-"}
// //             </p>
// //             <p>
// //               <b>Phone:</b> {user.Phone_Number || "-"}
// //             </p>
// //             <p>
// //               <b>Email:</b> {user.email || "-"}
// //             </p>
// //             <p>
// //               <b>Aadhar:</b> {user.Aadhar || "-"}
// //             </p>
// //           </div>
// //         </div>

// //         {/* Certificate Template */}
// //         <div
// //           ref={pdfRef}
// //           className="border rounded-xl bg-white text-black shadow-md p-6 mb-10"
// //         >
// //           <div className="text-center mb-4">
// //             <h2 className="text-2xl font-bold">Election Commission of India</h2>
// //             <p className="text-gray-600 text-sm">
// //               Web Casting Agent Declaration Certificate
// //             </p>
// //             <hr className="my-2 border-gray-400" />
// //           </div>

// //           <h2 className="text-center text-lg font-bold mb-3 underline">
// //             DECLARATION BY WEB CASTING AGENT
// //           </h2>

// //           <p className="text-center mb-4">
// //             I, <b>{user.Full_Name}</b>, S/o / D/o{" "}
// //             <b>{user.Father_Name || "________"}</b> do hereby make a solemn
// //             declaration in connection with the General Election to Lok Sabha
// //             2024, that:
// //           </p>

// //           <div className="mb-4 text-left pl-4">
// //             <p>A. I am not a close relative of any contesting candidate.</p>
// //             <p>
// //               B. No criminal case is pending against me in any court of law.
// //             </p>
// //           </div>

// //           <div className="flex justify-between items-start mt-6 gap-4">
// //             <div className="w-[180px] h-[180px] border border-gray-400 flex justify-center items-center overflow-hidden">
// //               {user.base64Photo ? (
// //                 <img
// //                   src={user.base64Photo}
// //                   alt="Profile"
// //                   className="object-cover w-full h-full"
// //                 />
// //               ) : (
// //                 <span>No Photo</span>
// //               )}
// //             </div>

// //             <div className="flex-1 text-sm leading-6">
// //               <p>
// //                 <b>Name:</b> {user.Full_Name}
// //               </p>
// //               <p>
// //                 <b>Father’s Name:</b> {user.Father_Name || "-"}
// //               </p>
// //               <p>
// //                 <b>District:</b> {user.District || "-"}
// //               </p>
// //               <p>
// //                 <b>Assembly:</b> {assembly}
// //               </p>
// //               <p>
// //                 <b>Mobile:</b> {user.Phone_Number || "-"}
// //               </p>
// //               <p>
// //                 <b>Aadhar:</b> {user.Aadhar || "-"}
// //               </p>
// //               <p>
// //                 <b>Address:</b> {user.address || "-"}
// //               </p>

// //               <div className="mt-4">
// //                 <p>Signature with Date: ______________________</p>
// //               </div>
// //             </div>
// //           </div>

// //           <div className="text-center text-xs text-gray-500 mt-6">
// //             Generated by Election Web Portal | © Brihaspathi Technologies
// //           </div>
// //         </div>

// //         {/* Upload Section */}
// //         <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
// //           <h4 className="text-lg font-semibold mb-4 text-gray-800">
// //             Upload Police Verified Certificate
// //           </h4>

// //           <Upload
// //             beforeUpload={(file) => {
// //               setSelectedFile(file);
// //               return false;
// //             }}
// //             accept=".jpg,.jpeg,.png,.pdf"
// //             maxCount={1}
// //             showUploadList={{ showPreviewIcon: false }}
// //           >
// //             <Button icon={<UploadOutlined />}>Select File</Button>
// //           </Upload>

// //           {selectedFile && (
// //             <p className="mt-3 text-gray-600">
// //               Selected File: <b>{selectedFile.name}</b>
// //             </p>
// //           )}

// //           <Button
// //             type="primary"
// //             className="mt-4 bg-green-600 hover:bg-green-700 text-white"
// //             onClick={handleUpload}
// //             disabled={!selectedFile || uploading}
// //           >
// //             {uploading ? "Uploading..." : "Upload Verified Certificate"}
// //           </Button>

// //           {user.verified_certificate?.length > 0 && (
// //             <div className="mt-8">
// //               <h4 className="text-md font-semibold mb-4">
// //                 Uploaded Certificates:
// //               </h4>
// //               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
// //                 {user.verified_certificate.map((file: any, index: number) => (
// //                   <div
// //                     key={file.id}
// //                     className="border rounded-lg overflow-hidden shadow-sm bg-white"
// //                   >
// //                     <div className="bg-gray-100 p-2 text-sm font-medium text-gray-700">
// //                       {index + 1}. {file.name}
// //                     </div>

// //                     {file.mime.includes("pdf") ? (
// //                       // use blob URL if available, fallback to direct URL
// //                       <iframe
// //                         src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
// //                         title={`Certificate ${index + 1}`}
// //                         className="w-full h-[400px] border-0"
// //                       />
// //                     ) : (
// //                       <img
// //                         src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
// //                         alt={`Certificate ${index + 1}`}
// //                         className="w-full object-contain max-h-[400px]"
// //                       />
// //                     )}

// //                     <div className="text-xs text-gray-500 px-2 py-1 border-t">
// //                       Uploaded on {new Date(file.createdAt).toLocaleString()}
// //                     </div>
// //                   </div>
// //                 ))}
// //               </div>
// //             </div>
// //           )}
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }

// "use client";

// import React, { useEffect, useState, useRef } from "react";
// import axios from "axios";
// import jsPDF from "jspdf";
// import html2canvas from "html2canvas";
// import { Button, Spin, message, Upload } from "antd";
// import { UploadOutlined } from "@ant-design/icons";

// export default function LoggedInUserCertificate() {
//   const [user, setUser] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [uploading, setUploading] = useState(false);
//   const [selectedFile, setSelectedFile] = useState<File | null>(null);
//   const [blobUrls, setBlobUrls] = useState<Record<number, string>>({});
//   const pdfRef = useRef<HTMLDivElement>(null);

//   const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

//   // Convert image URL → Base64
//   const getBase64Image = async (url: string) => {
//     try {
//       const response = await fetch(url, { mode: "cors" });
//       const blob = await response.blob();
//       return new Promise<string>((resolve, reject) => {
//         const reader = new FileReader();
//         reader.onloadend = () => resolve(reader.result as string);
//         reader.onerror = reject;
//         reader.readAsDataURL(blob);
//       });
//     } catch (error) {
//       console.error("Error converting image to base64:", error);
//       return "";
//     }
//   };

//   // Fetch current user with profile
//   const fetchUser = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       if (!token) {
//         message.error("Please log in again");
//         setLoading(false);
//         return;
//       }

//       const res = await axios.get(`${API_URL}/api/users/me?populate=profile`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       const fetchedUser = res.data?.user || res.data;
//       if (!fetchedUser?.profile) {
//         throw new Error("Profile not found. Please contact support.");
//       }

//       // Handle photo
//       const photoUrl = fetchedUser.profile.Photo?.[0]?.url
//         ? `${API_URL}${fetchedUser.profile.Photo[0].url}`
//         : null;
//       const base64Photo = photoUrl ? await getBase64Image(photoUrl) : "";

//       setUser({
//         ...fetchedUser,
//         profile: {
//           ...fetchedUser.profile,
//           base64Photo,
//         },
//       });
//     } catch (err) {
//       console.error("❌ User fetch error:", err);
//       message.error("Failed to load your profile");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchUser();
//   }, []);

//   // Create blob URLs for uploaded certificates
//   useEffect(() => {
//     let mounted = true;
//     const createBlobUrls = async () => {
//       const files = user?.profile?.verified_certificate || [];
//       if (!files.length) return;

//       try {
//         const pairs = await Promise.all(
//           files.map(async (file: any) => {
//             const url = `${API_URL}${file.url}`;
//             const res = await fetch(url, { mode: "cors" });
//             if (!res.ok) throw new Error(`Failed to fetch file ${file.id}`);
//             const blob = await res.blob();
//             return { id: file.id, blobUrl: URL.createObjectURL(blob) };
//           }),
//         );

//         if (!mounted) return;
//         const map: Record<number, string> = {};
//         pairs.forEach((p) => (map[p.id] = p.blobUrl));
//         setBlobUrls(map);
//       } catch (err) {
//         console.error("Error creating blob URLs:", err);
//       }
//     };

//     createBlobUrls();

//     return () => {
//       mounted = false;
//       Object.values(blobUrls).forEach(URL.revokeObjectURL);
//       setBlobUrls({});
//     };
//   }, [user?.profile?.verified_certificate?.length]);

//   // Download Certificate as PDF
//   const handleDownloadCertificate = async () => {
//     if (!pdfRef.current || !user?.profile) return;

//     try {
//       const canvas = await html2canvas(pdfRef.current, { scale: 2 });
//       const imgData = canvas.toDataURL("image/png");
//       const pdf = new jsPDF("p", "mm", "a4");
//       const imgProps = pdf.getImageProperties(imgData);
//       const pdfWidth = pdf.internal.pageSize.getWidth();
//       const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

//       pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
//       pdf.save(`${user.profile.Full_Name}_Certificate.pdf`);
//       message.success("Certificate downloaded!");
//     } catch (err) {
//       console.error("❌ PDF generation error:", err);
//       message.error("Failed to generate PDF.");
//     }
//   };

//   // Upload verified certificate
//   const handleUpload = async () => {
//     if (!selectedFile) {
//       message.warning("Please select a file first.");
//       return;
//     }

//     try {
//       setUploading(true);
//       const formData = new FormData();
//       formData.append("verified_certificate", selectedFile);
//       // ✅ Update the app-user (profile), not the auth user
//       formData.append("documentId", user.profile.documentId);

//       await axios.post(`${API_URL}/api/app-user/upload-certificate`, formData, {
//         headers: { "Content-Type": "multipart/form-data" },
//       });

//       message.success("✅ Verified certificate uploaded successfully!");
//       setSelectedFile(null);
//       fetchUser(); // Refresh to show new file
//     } catch (err) {
//       console.error("❌ Upload error:", err);
//       message.error("Failed to upload certificate.");
//     } finally {
//       setUploading(false);
//     }
//   };

//   // Loading state
//   if (loading) {
//     return (
//       <div className="flex h-screen items-center justify-center">
//         <Spin size="large" />
//       </div>
//     );
//   }

//   // Error state
//   if (!user?.profile) {
//     return (
//       <div className="flex h-screen items-center justify-center text-red-600">
//         Profile data not found. Please contact support.
//       </div>
//     );
//   }

//   // Safely access profile
//   const profile = user.profile;
//   const assembly = profile.Assembly || "-";

//   return (
//     <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
//       <div className="bg-white shadow-lg rounded-2xl p-6 sm:p-8 w-full max-w-3xl mx-auto">
//         {/* Header */}
//         <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
//           <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">
//             Coordinator Details – {profile.Full_Name}
//           </h3>
//           <Button
//             type="primary"
//             className="bg-green-600 hover:bg-green-700"
//             onClick={handleDownloadCertificate}
//           >
//             Download Certificate
//           </Button>
//         </div>

//         {/* User Details Section */}
//         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-8 text-gray-800 text-sm">
//           <div>
//             <p>
//               <b>Full Name:</b> {profile.Full_Name || "-"}
//             </p>
//             <p>
//               <b>Father’s Name:</b> {profile.Father_Name || "-"}
//             </p>
//             <p>
//               <b>Mother’s Name:</b> {profile.Mother_Name || "-"}
//             </p>
//             <p>
//               <b>District:</b> {profile.District || "-"}
//             </p>
//             <p>
//               <b>State:</b> {profile.State || "-"}
//             </p>
//           </div>
//           <div>
//             <p>
//               <b>Assembly:</b> {assembly}
//             </p>
//             <p>
//               <b>Village:</b> {profile.Village || "-"}
//             </p>
//             <p>
//               <b>Phone:</b> {profile.Phone_Number || "-"}
//             </p>
//             <p>
//               <b>Email:</b> {user.email || "-"}
//             </p>
//             <p>
//               <b>Aadhar:</b> {profile.Aadhar || "-"}
//             </p>
//           </div>
//         </div>

//         {/* Certificate Template */}
//         <div
//           ref={pdfRef}
//           className="border rounded-xl bg-white text-black shadow-md p-6 mb-8"
//         >
//           <div className="text-center mb-4">
//             <h2 className="text-xl sm:text-2xl font-bold">
//               Election Commission of India
//             </h2>
//             <p className="text-gray-600 text-sm">
//               Web Casting Agent Declaration Certificate
//             </p>
//             <hr className="my-2 border-gray-400" />
//           </div>

//           <h2 className="text-center text-lg font-bold mb-3 underline">
//             DECLARATION BY WEB CASTING AGENT
//           </h2>

//           <p className="text-center mb-4">
//             I, <b>{profile.Full_Name}</b>, S/o / D/o{" "}
//             <b>{profile.Father_Name || "________"}</b> do hereby make a solemn
//             declaration in connection with the General Election to Lok Sabha
//             2024, that:
//           </p>

//           <div className="mb-4 text-left pl-4 text-sm">
//             <p>A. I am not a close relative of any contesting candidate.</p>
//             <p>
//               B. No criminal case is pending against me in any court of law.
//             </p>
//           </div>

//           <div className="flex flex-col sm:flex-row justify-between items-start mt-6 gap-4">
//             <div className="w-full sm:w-[180px] h-[180px] border border-gray-400 flex justify-center items-center overflow-hidden">
//               {profile.base64Photo ? (
//                 <img
//                   src={profile.base64Photo}
//                   alt="Profile"
//                   className="object-cover w-full h-full"
//                 />
//               ) : (
//                 <span className="text-gray-500 text-xs">No Photo</span>
//               )}
//             </div>

//             <div className="flex-1 text-sm leading-6 min-w-0">
//               <p>
//                 <b>Name:</b> {profile.Full_Name}
//               </p>
//               <p>
//                 <b>Father’s Name:</b> {profile.Father_Name || "-"}
//               </p>
//               <p>
//                 <b>District:</b> {profile.District || "-"}
//               </p>
//               <p>
//                 <b>Assembly:</b> {assembly}
//               </p>
//               <p>
//                 <b>Mobile:</b> {profile.Phone_Number || "-"}
//               </p>
//               <p>
//                 <b>Aadhar:</b> {profile.Aadhar || "-"}
//               </p>
//               <p>
//                 <b>Address:</b> {profile.address || "-"}
//               </p>

//               <div className="mt-4">
//                 <p>Signature with Date: ______________________</p>
//               </div>
//             </div>
//           </div>

//           <div className="text-center text-xs text-gray-500 mt-6">
//             Generated by Election Web Portal | © Brihaspathi Technologies
//           </div>
//         </div>

//         {/* Upload Section */}
//         <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
//           <h4 className="text-lg font-semibold mb-4 text-gray-800">
//             Upload Police Verified Certificate
//           </h4>

//           <Upload
//             beforeUpload={(file) => {
//               setSelectedFile(file);
//               return false;
//             }}
//             accept=".jpg,.jpeg,.png,.pdf"
//             maxCount={1}
//             showUploadList={false}
//           >
//             <Button icon={<UploadOutlined />}>Select File</Button>
//           </Upload>

//           {selectedFile && (
//             <p className="mt-3 text-gray-600 text-sm">
//               Selected File: <b>{selectedFile.name}</b>
//             </p>
//           )}

//           <Button
//             type="primary"
//             className="mt-4 bg-green-600 hover:bg-green-700"
//             onClick={handleUpload}
//             disabled={!selectedFile || uploading}
//             loading={uploading}
//           >
//             Upload Verified Certificate
//           </Button>

//           {/* Uploaded Certificates */}
//           {profile.verified_certificate?.length > 0 && (
//             <div className="mt-8">
//               <h4 className="text-md font-semibold mb-4">
//                 Uploaded Certificates:
//               </h4>
//               <div className="grid grid-cols-1 gap-6">
//                 {profile.verified_certificate.map(
//                   (file: any, index: number) => (
//                     <div
//                       key={file.id}
//                       className="border rounded-lg overflow-hidden shadow-sm bg-white"
//                     >
//                       <div className="bg-gray-100 p-2 text-sm font-medium text-gray-700">
//                         {index + 1}. {file.name}
//                       </div>

//                       {file.mime.includes("pdf") ? (
//                         <iframe
//                           src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
//                           title={`Certificate ${index + 1}`}
//                           className="w-full h-[400px] border-0"
//                         />
//                       ) : (
//                         <img
//                           src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
//                           alt={`Certificate ${index + 1}`}
//                           className="w-full object-contain max-h-[400px]"
//                         />
//                       )}

//                       <div className="text-xs text-gray-500 px-2 py-1 border-t">
//                         Uploaded on {new Date(file.createdAt).toLocaleString()}
//                       </div>
//                     </div>
//                   ),
//                 )}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

"use client";

import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Button, Spin, message, Upload } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import api from "@/lib/api";

export default function LoggedInUserCertificate() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [blobUrls, setBlobUrls] = useState<Record<number, string>>({});
  const pdfRef = useRef<HTMLDivElement>(null);

  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  // Convert image URL → Base64
  const getBase64Image = async (url: string) => {
    try {
      // Use proxy through your Next.js API to avoid CORS
      const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      const blob = await response.blob();
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error("Error converting image to base64:", error);
      return "";
    }
  };

  // Fetch current user
  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        message.error("Please log in again.");
        setLoading(false);
        return;
      }

      // Step 1: Get auth user
      const authRes = await axios.get(`${API_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const authUser = authRes.data;
      if (!authUser?.documentId) {
        throw new Error("Auth user missing");
      }

      // Step 2: Find the app-user that has this auth user linked
      const appUsersRes = await axios.get(
        `${API_URL}/api/app-users?filters[user][documentId][$eq]=${authUser.documentId}&populate[Photo]=true&populate[verified_certificate]=true`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const appUsers = appUsersRes.data.data || [];
      let profileUser;

      if (appUsers.length === 0) {
        // Try alternative: maybe the app-user was created by this user
        const appUsersByCreated = await axios.get(
          `${API_URL}/api/app-users?filters[createdby][documentId][$eq]=${authUser.documentId}&populate[Photo]=true&populate[verified_certificate]=true`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const createdAppUsers = appUsersByCreated.data.data || [];
        if (createdAppUsers.length === 0) {
          throw new Error("No profile found");
        }
        profileUser = createdAppUsers[0];
      } else {
        profileUser = appUsers[0];
      }

      // Handle photo
      const photoUrl = profileUser.Photo?.[0]?.url
        ? `${API_URL}${profileUser.Photo[0].url}`
        : null;

      setUser({
        ...profileUser,
        photoUrl,
        email: authUser.email,
      });

      console.log("Fetched user:", profileUser);
    } catch (err) {
      console.error("❌ Error fetching user:", err);
      message.error("Failed to fetch user data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  // Create blob URLs for uploaded files
  useEffect(() => {
    let mounted = true;
    const createBlobUrls = async () => {
      const files = user?.verified_certificate || [];
      if (!files.length) return;

      try {
        const pairs = await Promise.all(
          files.map(async (file: any) => {
            const url = `${API_URL}${file.url}`;
            const res = await fetch(url, { mode: "cors" });
            if (!res.ok) throw new Error("Failed to fetch file");
            const blob = await res.blob();
            return { id: file.id, blobUrl: URL.createObjectURL(blob) };
          }),
        );

        if (!mounted) return;
        const map: Record<number, string> = {};
        pairs.forEach((p) => (map[p.id] = p.blobUrl));
        setBlobUrls(map);
      } catch (err) {
        console.error("Error creating blob URLs:", err);
      }
    };

    createBlobUrls();

    return () => {
      mounted = false;
      Object.values(blobUrls).forEach(URL.revokeObjectURL);
      setBlobUrls({});
    };
  }, [user?.verified_certificate?.length]);

  // Download Certificate
  const handleDownloadCertificate = async () => {
    if (!pdfRef.current || !user) return;

    try {
      const canvas = await html2canvas(pdfRef.current, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${user.Full_Name || user.username}_Certificate.pdf`);
      message.success("Certificate downloaded!");
    } catch (err) {
      console.error("❌ PDF generation error:", err);
      message.error("Failed to generate PDF.");
    }
  };

  // Upload verified certificate
  const handleUpload = async () => {
    if (!selectedFile) {
      message.warning("Please select a file first.");
      return;
    }

    try {
      setUploading(true);

      // Upload file via Strapi /upload endpoint
      const uploadFormData = new FormData();
      uploadFormData.append("files", selectedFile);

      // First upload the file
      const uploadRes = await axios.post(
        `${API_URL}/api/upload`,
        uploadFormData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      const uploadedFileId = uploadRes.data[0]?.id;

      if (!uploadedFileId) {
        throw new Error("File upload failed - no ID returned");
      }

      // Then link the uploaded file to the verified_certificate field
      await axios.put(
        `${API_URL}/api/app-users/${user.documentId}`,
        {
          data: {
            verified_certificate: [uploadedFileId],
          },
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      message.success("✅ Verified certificate uploaded successfully!");
      setSelectedFile(null);
      fetchUser(); // Refresh to show uploaded certificate
    } catch (err) {
      console.error("❌ Upload error:", err);
      message.error("Failed to upload certificate.");
    } finally {
      setUploading(false);
    }
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Spin size="large" />
      </div>
    );

  if (!user)
    return (
      <div className="flex h-screen items-center justify-center text-red-600">
        No user data found.
      </div>
    );

  const assembly = user.assemblies?.[0]?.Assembly_Name || user.Assembly || "-";

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-6 flex justify-center">
      <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-3xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-semibold text-gray-800">
            Coordinator Details – {user.Full_Name}
          </h3>
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={handleDownloadCertificate}
          >
            Download Certificate
          </Button>
        </div>

        {/* User Details Section */}
        <div className="grid grid-cols-2 gap-6 mb-8 text-gray-800">
          <div>
            <p>
              <b>Full Name:</b> {user.Full_Name}
            </p>
            <p>
              <b>Father’s Name:</b> {user.Father_Name || "-"}
            </p>
            <p>
              <b>Mother’s Name:</b> {user.Mother_Name || "-"}
            </p>
            <p>
              <b>District:</b> {user.District || "-"}
            </p>
            <p>
              <b>State:</b> {user.State || "-"}
            </p>
          </div>
          <div>
            <p>
              <b>Assembly:</b> {assembly}
            </p>
            <p>
              <b>Village:</b> {user.Village || "-"}
            </p>
            <p>
              <b>Phone:</b> {user.Phone_Number || "-"}
            </p>
            <p>
              <b>Email:</b> {user.email || "-"}
            </p>
            <p>
              <b>Aadhar:</b> {user.Aadhar || "-"}
            </p>
          </div>
        </div>

        {/* Certificate Template */}
        <div
          ref={pdfRef}
          className="border rounded-xl bg-white text-black shadow-md p-6 mb-10"
        >
          <div className="text-center mb-4">
            <h2 className="text-2xl font-bold">Election Commission of India</h2>
            <p className="text-gray-600 text-sm">
              Web Casting Agent Declaration Certificate
            </p>
            <hr className="my-2 border-gray-400" />
          </div>

          <h2 className="text-center text-lg font-bold mb-3 underline">
            DECLARATION BY WEB CASTING AGENT
          </h2>

          <p className="text-center mb-4">
            I, <b>{user.Full_Name}</b>, S/o / D/o{" "}
            <b>{user.Father_Name || "________"}</b> do hereby make a solemn
            declaration in connection with the General Election to Lok Sabha
            2024, that:
          </p>

          <div className="mb-4 text-left pl-4">
            <p>A. I am not a close relative of any contesting candidate.</p>
            <p>
              B. No criminal case is pending against me in any court of law.
            </p>
          </div>

          <div className="flex justify-between items-start mt-6 gap-4">
            <div className="w-[180px] h-[180px] border border-gray-400 flex justify-center items-center overflow-hidden">
              {user.photoUrl ? (
                <img
                  src={user.photoUrl}
                  alt="Profile"
                  className="object-cover w-full h-full"
                />
              ) : (
                <span className="text-gray-500">No Photo</span>
              )}
            </div>

            <div className="flex-1 text-sm leading-6">
              <p>
                <b>Name:</b> {user.Full_Name}
              </p>
              <p>
                <b>Father’s Name:</b> {user.Father_Name || "-"}
              </p>
              <p>
                <b>District:</b> {user.District || "-"}
              </p>
              <p>
                <b>Assembly:</b> {assembly}
              </p>
              <p>
                <b>Mobile:</b> {user.Phone_Number || "-"}
              </p>
              <p>
                <b>Aadhar:</b> {user.Aadhar || "-"}
              </p>
              <p>
                <b>Address:</b> {user.address || "-"}
              </p>

              <div className="mt-4">
                <p>Signature with Date: ______________________</p>
              </div>
            </div>
          </div>

          <div className="text-center text-xs text-gray-500 mt-6">
            Generated by Election Web Portal | © Brihaspathi Technologies
          </div>
        </div>

        {/* Upload Section */}
        <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
          <h4 className="text-lg font-semibold mb-4 text-gray-800">
            Upload Verified Certificate
          </h4>

          <Upload
            beforeUpload={(file) => {
              setSelectedFile(file);
              return false;
            }}
            accept=".jpg,.jpeg,.png,.pdf"
            maxCount={1}
            showUploadList={{ showPreviewIcon: false }}
          >
            <Button icon={<UploadOutlined />}>Select File</Button>
          </Upload>

          {selectedFile && (
            <p className="mt-3 text-gray-600">
              Selected File: <b>{selectedFile.name}</b>
            </p>
          )}

          <Button
            type="primary"
            className="mt-4 bg-green-600 hover:bg-green-700 text-white"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
          >
            {uploading ? "Uploading..." : "Upload Verified Certificate"}
          </Button>

          {user.verified_certificate?.length > 0 && (
            <div className="mt-8">
              <h4 className="text-md font-semibold mb-4">
                Uploaded Certificates:
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {user.verified_certificate.map((file: any, index: number) => (
                  <div
                    key={file.id}
                    className="border rounded-lg overflow-hidden shadow-sm bg-white"
                  >
                    <div className="bg-gray-100 p-2 text-sm font-medium text-gray-700">
                      {index + 1}. {file.name}
                    </div>

                    {file.mime.includes("pdf") ? (
                      <iframe
                        src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
                        title={`Certificate ${index + 1}`}
                        className="w-full h-[400px] border-0"
                      />
                    ) : (
                      <img
                        src={blobUrls[file.id] ?? `${API_URL}${file.url}`}
                        alt={`Certificate ${index + 1}`}
                        className="w-full object-contain max-h-[400px]"
                      />
                    )}

                    <div className="text-xs text-gray-500 px-2 py-1 border-t">
                      Uploaded on {new Date(file.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
