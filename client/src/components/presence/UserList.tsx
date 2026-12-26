import { useWhiteboardStore } from "../../store/whiteboardStore";

export default function UserList() {
  const { users } = useWhiteboardStore();

  return (
    <div className="user-list" id="user-list">
      <span className="user-list-label">Online ({users.length})</span>
      <div className="user-avatars">
        {users.map((user) => (
          <div
            key={user.id}
            className="user-avatar"
            style={{ background: user.color }}
            title={user.name}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
        ))}
      </div>
    </div>
  );
}
