"use client";
import React, { useState } from "react";
import { Modal, Button } from "antd";

interface SurveyModalProps {
  open: boolean;
  onClose: () => void;
  locationId: string;
}

export default function SurveyModal({
  open,
  onClose,
  locationId,
}: SurveyModalProps) {
  const [form, setForm] = useState({
    Power_Available: false,
    Network_Available: false,
    site_condition: "Good",
    Remarks: "",
  });

  const handleSubmit = async () => {
    // Your existing submit logic here
    console.log("Submit survey");
    onClose();
  };

  return (
    <Modal title="Raise Survey" open={open} onCancel={onClose} footer={null}>
      {/* Your existing survey form fields */}
      <div className="space-y-4">
        <div className="flex justify-between">
          <span>Power</span>
          <input
            type="checkbox"
            checked={form.Power_Available}
            onChange={(e) =>
              setForm({ ...form, Power_Available: e.target.checked })
            }
          />
        </div>
        {/* Add other fields */}
        <Button onClick={handleSubmit} type="primary">
          Submit
        </Button>
      </div>
    </Modal>
  );
}
