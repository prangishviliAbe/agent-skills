# When something has already happened

Read when: A credential leaked, a site or account is compromised, data was exposed, or strange activity needs explaining.

Act in this order: **stop the harm, keep the evidence, find the way in, close it, then restore.** Cleaning first destroys the only record of what happened, and restoring first puts the hole back. Production changes, revocations, and notices to people belong to the owner. Prepare them, and act only with their approval.

## A leaked key

1. **Rotate or revoke it at the provider.** Everything else is secondary. A key pushed to a public repository is typically found by bots within minutes.
2. Read the provider's usage log from the time of the leak, not from when it was noticed.
3. Replace it where it is used and confirm the application works with the new one.
4. Look for what the old key could create: new users, new keys, new servers, webhooks, forwarding rules. Rotation does not remove those.
5. Remove it from the code. Rewriting history is optional once the key is dead, and it disrupts everyone with a clone.
6. Prevent the next one: push protection, a pre-commit scan, short-lived credentials.

## A compromised website

Signs: unknown administrators, redirects only for mobile or search visitors, spam pages in search results, changed files in core directories, PHP in upload folders, unexplained cron jobs or outgoing mail.

```bash partial
# WordPress: compare with originals, and list what changed recently. Read-only.
wp core verify-checksums
wp plugin verify-checksums --all
wp user list --role=administrator --fields=ID,user_login,user_registered
wp cron event list
find . -name '*.php' -newermt '<date before the incident>' -not -path './wp-content/cache/*'
find wp-content/uploads -name '*.php'
```

1. Put up a maintenance page or restrict access by address.
2. Copy files, database, and access logs somewhere safe, with timestamps preserved.
3. Find the entry point: the first suspicious request in the access log, the first modified file, the outdated plugin. If it cannot be found, say so, because it is still open.
4. Rebuild from known-good sources. Install core, plugins, and theme fresh and bring over only content that has been checked. Picking malware out of files by hand usually misses one.
5. Change every credential the server knew: database, administrators, salts, SFTP, API keys, hosting panel.
6. Watch for its return for several weeks.

## A compromised account

End all sessions, then change the password, then check MFA devices, recovery email and phone, connected applications, API keys, and mail forwarding rules. Attackers add these to come back. Only then review what was read or sent.

## Exposed data

Establish facts before anyone writes a statement:

```text
What data:      fields, number of people, how sensitive
Exposed from:   first possible time to closed time (UTC)
Accessed:       evidence of access, or evidence that logs are insufficient to know
By whom:        addresses, accounts, user agents
Closed by:      the change, and how it was verified
Still unknown:
```

"No evidence of access" is honest only if the logs would have shown it. Laws on notifying authorities and affected people have short deadlines, 72 hours under the GDPR and similar elsewhere. Tell the owner to get legal advice early.

## Afterwards

Write down the timeline, the cause, why it was not caught, and at most five changes with an owner and a date. Describe systems and decisions and leave blame out. Add the test or alert that would have caught it.
