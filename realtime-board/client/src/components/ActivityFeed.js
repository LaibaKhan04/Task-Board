import React, { useEffect, useState } from "react";
import API from "../api";

export default function ActivityFeed() {
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      const res = await API.get("/activities");
      setActivities(res.data);
    };
    fetchLogs();
  }, []);

  return (
    <div style={{ border: "1px solid #eee", padding: "10px" }}>
      <h3>Activity Feed</h3>
      <ul>
        {activities.map((log) => (
          <li key={log._id}>{log.message}</li>
        ))}
      </ul>
    </div>
  );
}
