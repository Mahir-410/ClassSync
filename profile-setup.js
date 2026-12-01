/* ClassSync — after-login profile setup.
   Shows a modal asking for a 3-digit access code, name, and (for students)
   section. Writes through the claim_profile RPC in supabase/09_profile_claim.sql. */
(function(){
  'use strict';

  window.showProfileSetup = function(client, onDone){
    var old = document.getElementById('cs-profile-setup'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'cs-profile-setup';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px';
    wrap.innerHTML =
      '<div style="background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:22px;width:100%;max-width:420px;box-shadow:0 12px 40px rgba(0,0,0,.35)">' +
        '<h2 style="margin:0 0 6px;font-size:18px">Complete your profile</h2>' +
        '<p class="sub" style="margin-bottom:14px">Enter your access code and details to finish signing in.</p>' +
        '<label class="label">Access code</label>' +
        '<input id="csCode" inputmode="numeric" maxlength="3" placeholder="e.g. 100" style="width:100%;margin-bottom:10px">' +
        '<p class="sub" style="margin:-4px 0 12px">001 Admin · 030 Coordinator · 040 Section Office · 080 Teacher · 100 Student</p>' +
        '<label class="label">Full name</label>' +
        '<input id="csName" placeholder="Your name" style="width:100%;margin-bottom:10px">' +
        '<label class="label">Section / Batch</label>' +
        '<input id="csSection" placeholder="e.g. 68A (students)" style="width:100%">' +
        '<p class="sub" style="margin:6px 0 12px">Required for students (code 100).</p>' +
        '<div id="csErr" style="color:var(--red);font-size:13px;min-height:18px"></div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end">' +
          '<button class="b alt" id="csCancel">Cancel</button>' +
          '<button class="b" id="csSave">Save &amp; continue</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    document.getElementById('csCancel').onclick = function(){ wrap.remove(); onDone(false); };
    document.getElementById('csSave').onclick = async function(){
      var code = (document.getElementById('csCode').value || '').trim();
      var name = (document.getElementById('csName').value || '').trim();
      var section = (document.getElementById('csSection').value || '').trim();
      var err = document.getElementById('csErr');
      if (!name){ err.textContent = 'Please enter your name.'; return; }
      if (!/^\d{3}$/.test(code)){ err.textContent = 'Enter a 3-digit access code.'; return; }
      if (code === '100' && !section){ err.textContent = 'Students must enter a section.'; return; }
      var btn = document.getElementById('csSave'); btn.disabled = true; btn.textContent = 'Saving...';
      var res = await client.rpc('claim_profile', { p_name: name, p_section: section || null, p_code: code });
      btn.disabled = false; btn.textContent = 'Save & continue';
      if (res && res.error){ err.textContent = res.error.message || 'Could not save profile.'; return; }
      wrap.remove(); onDone(true);
    };
  };
})();
