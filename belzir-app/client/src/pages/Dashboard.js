import React, { useEffect, useState } from "react";
import "../styles/dashboard.css";
import axios from "axios";
import { API_URL } from "../components/config";

const Dashboard = () => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/api/users/all-users`) // ✅ correct API
      .then(res => setUsers(res.data))
      .catch(err => console.log(err));
  }, []);

  return (
  <div>
    <h2 className="page-title">Dashboard</h2>
    <p>Total Users: {users.length}</p>
  </div>
);
};

export default Dashboard;