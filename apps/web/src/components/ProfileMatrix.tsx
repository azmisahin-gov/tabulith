import { telecomTrProfiles } from "@tabulith/profile-telecom-tr";

export function ProfileMatrix() {
  return (
    <section className="card">
      <h2>Operatör profilleri</h2>
      <p className="muted">
        Doğrulanmış profil yalnız sentetik altın testle eşleşen genel profildir. Operatöre özgü
        profiller gerçek dosya örneğiyle doğrulanmadığı için kayıtları incelemeye ayırır.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Profil</th>
              <th scope="col">Durum</th>
              <th scope="col">Not</th>
            </tr>
          </thead>
          <tbody>
            {telecomTrProfiles.map((profile) => (
              <tr key={profile.id}>
                <td>
                  <strong>{profile.organizationLabel}</strong>
                  <br />
                  <code>{profile.id}</code>
                </td>
                <td>
                  <span
                    className={`badge badge--${profile.verification === "verified" ? "destekleniyor" : "deneysel"}`}
                  >
                    {profile.verification === "verified" ? "Doğrulanmış" : "Deneysel"}
                  </span>
                </td>
                <td className="muted">{profile.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
