import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import UserTable from "./UserTable";
import axios from "axios";
import { API_URL } from "../components/config";

const SystemUsers = () => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/api/users`)
      .then(res => setUsers(res.data))
      .catch(err => console.log(err));
  }, []);

  return (
    <div className="dashboard-container">
      <Sidebar />
      <div className="main-content">
       
        <UserTable users={users} />
      </div>
    </div>
  );
};

export default SystemUsers;